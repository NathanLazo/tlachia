//! Tlachia — on-chain anchor for cattle supply-chain traceability.
//!
//! The off-chain ledger (PostgreSQL) stores every trace event with its full
//! payload. Each event is reduced to a SHA-256 digest and folded into a hash
//! chain per animal:
//!
//!   genesis = sha256("tlachia/genesis" || tag_hash)
//!   head'   = sha256(head || event_hash)
//!
//! Only the chain head lives on-chain (one fixed-size PDA per animal), so the
//! cost is constant per event while any tampering with historical rows in the
//! database breaks the recomputed head. Anyone can verify an animal by reading
//! its `Asset` account and replaying the public event digests.

use anchor_lang::prelude::*;
use anchor_lang::solana_program::hash::hashv;

declare_id!("7mxpgPt41BSKNHoHPMVPcbftWewkYQYKY1YDJozuZtZ7");

pub const REGISTRY_SEED: &[u8] = b"registry";
pub const OPERATOR_SEED: &[u8] = b"operator";
pub const ASSET_SEED: &[u8] = b"asset";
pub const GENESIS_DOMAIN: &[u8] = b"tlachia/genesis";

/// Supply-chain stages, mirrored by `TraceStage` in the web app.
pub mod stage {
    pub const REGISTRATION: u8 = 0;
    pub const BREEDING: u8 = 1;
    pub const TRANSPORT: u8 = 2;
    pub const SLAUGHTER: u8 = 3;
    pub const PROCESSING: u8 = 4;
    pub const RETAIL: u8 = 5;
    pub const SOLD: u8 = 6;
}

#[program]
pub mod tlachia {
    use super::*;

    /// Creates the singleton registry. The signer becomes its authority.
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let registry = &mut ctx.accounts.registry;
        registry.authority = ctx.accounts.authority.key();
        registry.operator_count = 0;
        registry.asset_count = 0;
        registry.bump = ctx.bumps.registry;
        Ok(())
    }

    /// Hands registry authority to a new key (e.g. a multisig).
    pub fn transfer_authority(ctx: Context<AdminOnly>, new_authority: Pubkey) -> Result<()> {
        ctx.accounts.registry.authority = new_authority;
        Ok(())
    }

    /// Authorizes `signer` to write events on behalf of organization `org`.
    pub fn add_operator(ctx: Context<AddOperator>, org: [u8; 32]) -> Result<()> {
        let operator = &mut ctx.accounts.operator;
        operator.registry = ctx.accounts.registry.key();
        operator.signer = ctx.accounts.signer.key();
        operator.org = org;
        operator.active = true;
        operator.added_at = Clock::get()?.unix_timestamp;
        operator.bump = ctx.bumps.operator;

        let registry = &mut ctx.accounts.registry;
        registry.operator_count = registry
            .operator_count
            .checked_add(1)
            .ok_or(TlachiaError::Overflow)?;

        emit!(OperatorChanged {
            signer: operator.signer,
            org,
            active: true,
        });
        Ok(())
    }

    /// Suspends or re-enables an operator without closing its account.
    pub fn set_operator_active(ctx: Context<SetOperatorActive>, active: bool) -> Result<()> {
        let operator = &mut ctx.accounts.operator;
        operator.active = active;
        emit!(OperatorChanged {
            signer: operator.signer,
            org: operator.org,
            active,
        });
        Ok(())
    }

    /// Registers an animal (ear tag) and seeds its hash chain with the genesis head.
    pub fn register_asset(
        ctx: Context<RegisterAsset>,
        tag_hash: [u8; 32],
        custodian: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let asset = &mut ctx.accounts.asset;
        asset.registry = ctx.accounts.registry.key();
        asset.tag_hash = tag_hash;
        asset.custodian = custodian;
        asset.head = genesis_head(&tag_hash);
        asset.event_count = 0;
        asset.stage = stage::REGISTRATION;
        asset.created_at = now;
        asset.updated_at = now;
        asset.last_operator = ctx.accounts.signer.key();
        asset.bump = ctx.bumps.asset;

        let registry = &mut ctx.accounts.registry;
        registry.asset_count = registry
            .asset_count
            .checked_add(1)
            .ok_or(TlachiaError::Overflow)?;

        emit!(AssetRegistered {
            tag_hash,
            custodian,
            head: asset.head,
        });
        Ok(())
    }

    /// Folds one event digest into the animal's chain.
    ///
    /// `index` must equal the current `event_count`: this makes the call
    /// idempotent for the relayer (a retried append fails with
    /// `IndexMismatch` instead of double-appending) and enforces ordering.
    pub fn append_event(
        ctx: Context<AppendEvent>,
        index: u64,
        event_hash: [u8; 32],
        next_stage: u8,
        custodian: [u8; 32],
    ) -> Result<()> {
        let asset = &mut ctx.accounts.asset;

        require!(index == asset.event_count, TlachiaError::IndexMismatch);
        require!(next_stage <= stage::SOLD, TlachiaError::InvalidStage);
        require!(asset.stage != stage::SOLD, TlachiaError::AssetClosed);
        // Once an animal reaches the slaughterhouse it can never move back.
        require!(
            !(asset.stage >= stage::SLAUGHTER && next_stage < asset.stage),
            TlachiaError::StageRegression
        );

        asset.head = chain_head(&asset.head, &event_hash);
        asset.event_count = asset
            .event_count
            .checked_add(1)
            .ok_or(TlachiaError::Overflow)?;
        asset.stage = next_stage;
        asset.custodian = custodian;
        asset.updated_at = Clock::get()?.unix_timestamp;
        asset.last_operator = ctx.accounts.signer.key();

        emit!(EventAppended {
            tag_hash: asset.tag_hash,
            index,
            event_hash,
            head: asset.head,
            stage: next_stage,
            custodian,
        });
        Ok(())
    }
}

pub fn genesis_head(tag_hash: &[u8; 32]) -> [u8; 32] {
    hashv(&[GENESIS_DOMAIN, tag_hash]).to_bytes()
}

pub fn chain_head(head: &[u8; 32], event_hash: &[u8; 32]) -> [u8; 32] {
    hashv(&[head, event_hash]).to_bytes()
}

// ───────────────────────────── Accounts ─────────────────────────────

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Registry::INIT_SPACE,
        seeds = [REGISTRY_SEED],
        bump
    )]
    pub registry: Account<'info, Registry>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AdminOnly<'info> {
    #[account(mut, seeds = [REGISTRY_SEED], bump = registry.bump, has_one = authority)]
    pub registry: Account<'info, Registry>,
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct AddOperator<'info> {
    #[account(mut, seeds = [REGISTRY_SEED], bump = registry.bump, has_one = authority)]
    pub registry: Account<'info, Registry>,
    #[account(
        init,
        payer = authority,
        space = 8 + Operator::INIT_SPACE,
        seeds = [OPERATOR_SEED, signer.key().as_ref()],
        bump
    )]
    pub operator: Account<'info, Operator>,
    /// CHECK: only its address is stored; it signs later instructions.
    pub signer: UncheckedAccount<'info>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetOperatorActive<'info> {
    #[account(seeds = [REGISTRY_SEED], bump = registry.bump, has_one = authority)]
    pub registry: Account<'info, Registry>,
    #[account(
        mut,
        seeds = [OPERATOR_SEED, operator.signer.as_ref()],
        bump = operator.bump,
        has_one = registry
    )]
    pub operator: Account<'info, Operator>,
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(tag_hash: [u8; 32])]
pub struct RegisterAsset<'info> {
    #[account(mut, seeds = [REGISTRY_SEED], bump = registry.bump)]
    pub registry: Account<'info, Registry>,
    #[account(
        seeds = [OPERATOR_SEED, signer.key().as_ref()],
        bump = operator.bump,
        has_one = registry,
        constraint = operator.active @ TlachiaError::OperatorInactive
    )]
    pub operator: Account<'info, Operator>,
    #[account(
        init,
        payer = signer,
        space = 8 + Asset::INIT_SPACE,
        seeds = [ASSET_SEED, tag_hash.as_ref()],
        bump
    )]
    pub asset: Account<'info, Asset>,
    #[account(mut)]
    pub signer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AppendEvent<'info> {
    #[account(seeds = [REGISTRY_SEED], bump = registry.bump)]
    pub registry: Account<'info, Registry>,
    #[account(
        seeds = [OPERATOR_SEED, signer.key().as_ref()],
        bump = operator.bump,
        has_one = registry,
        constraint = operator.active @ TlachiaError::OperatorInactive
    )]
    pub operator: Account<'info, Operator>,
    #[account(
        mut,
        seeds = [ASSET_SEED, asset.tag_hash.as_ref()],
        bump = asset.bump,
        has_one = registry
    )]
    pub asset: Account<'info, Asset>,
    pub signer: Signer<'info>,
}

// ───────────────────────────── State ─────────────────────────────

#[account]
#[derive(InitSpace)]
pub struct Registry {
    pub authority: Pubkey,
    pub operator_count: u32,
    pub asset_count: u64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Operator {
    pub registry: Pubkey,
    pub signer: Pubkey,
    /// sha256 of the off-chain organization id.
    pub org: [u8; 32],
    pub active: bool,
    pub added_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Asset {
    pub registry: Pubkey,
    /// sha256 of the normalized ear tag (no PII on-chain).
    pub tag_hash: [u8; 32],
    /// sha256 of the custodian organization id.
    pub custodian: [u8; 32],
    pub head: [u8; 32],
    pub event_count: u64,
    pub stage: u8,
    pub created_at: i64,
    pub updated_at: i64,
    pub last_operator: Pubkey,
    pub bump: u8,
}

// ───────────────────────────── Events ─────────────────────────────

#[event]
pub struct OperatorChanged {
    pub signer: Pubkey,
    pub org: [u8; 32],
    pub active: bool,
}

#[event]
pub struct AssetRegistered {
    pub tag_hash: [u8; 32],
    pub custodian: [u8; 32],
    pub head: [u8; 32],
}

#[event]
pub struct EventAppended {
    pub tag_hash: [u8; 32],
    pub index: u64,
    pub event_hash: [u8; 32],
    pub head: [u8; 32],
    pub stage: u8,
    pub custodian: [u8; 32],
}

// ───────────────────────────── Errors ─────────────────────────────

#[error_code]
pub enum TlachiaError {
    #[msg("Operator is not active")]
    OperatorInactive,
    #[msg("Event index does not match the asset's event count")]
    IndexMismatch,
    #[msg("Unknown stage")]
    InvalidStage,
    #[msg("Stage cannot move back after slaughter")]
    StageRegression,
    #[msg("Asset is sold; no further events are accepted")]
    AssetClosed,
    #[msg("Arithmetic overflow")]
    Overflow,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn chain_is_order_sensitive() {
        let tag = [7u8; 32];
        let g = genesis_head(&tag);
        let a = [1u8; 32];
        let b = [2u8; 32];
        let ab = chain_head(&chain_head(&g, &a), &b);
        let ba = chain_head(&chain_head(&g, &b), &a);
        assert_ne!(ab, ba);
        assert_ne!(g, ab);
    }

    /// Same vector is produced by src/lib/trace/hash.ts (Web Crypto) in the web app.
    #[test]
    fn matches_web_app_vector() {
        let hex = |b: [u8; 32]| b.iter().map(|x| format!("{x:02x}")).collect::<String>();
        let g = genesis_head(&[7u8; 32]);
        assert_eq!(hex(g), "f27970bc66797e9a0f1b6c31ac481768b495a8ef4edc3be357255f0f88fe0e44");
        assert_eq!(
            hex(chain_head(&g, &[1u8; 32])),
            "ee815c796e6cf37704641c9dbe2d0c9755ab5732151ce07ad10315f284609888"
        );
    }
}
