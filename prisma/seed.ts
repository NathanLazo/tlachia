/**
 * Demo data: one organization per supply-chain role and an animal walked
 * from ear tag to sale. Uses the same pure libs as the server (hash, flow,
 * rules, forms) so the seeded chains verify exactly like real ones.
 *
 * Run: pnpm db:seed   (password for every demo user: tlachia-demo)
 */
import { PrismaClient, type OrganizationKind, type Prisma } from "@prisma/client";
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { nextStage, transfersCustody } from "../src/lib/trace/flow";
import { payloadSchema, type TraceEventType } from "../src/lib/trace/forms";
import { chainHead, eventHashOf, genesisHead, tagHashOf } from "../src/lib/trace/hash";
import { evaluateRules } from "../src/lib/trace/rules";
import type { TraceStage } from "../src/lib/trace/stages";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const DAY = 86_400_000;
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY);

type Org = { id: string; name: string; kind: OrganizationKind; userId: string; userName: string };

async function org(name: string, kind: OrganizationKind, email: string, userName: string, state: string, registryKey: string): Promise<Org> {
  const passwordHash = await bcrypt.hash("tlachia-demo", 12);
  const o = await db.organization.upsert({
    where: { slug: email.split("@")[0]! },
    create: { name, kind, slug: email.split("@")[0]!, state, registryKey },
    update: {},
  });
  const u = await db.user.upsert({
    where: { email },
    create: { email, name: userName, passwordHash, activeOrganizationId: o.id, memberships: { create: { organizationId: o.id, role: "OWNER" } } },
    update: {},
  });
  return { id: o.id, name: o.name, kind, userId: u.id, userName: u.name };
}

async function register(by: Org, earTag: string, breed: string, sex: "MALE" | "FEMALE", birthDaysAgo: number) {
  const exists = await db.animal.findUnique({ where: { earTag } });
  if (exists) return exists.id;
  const tagHash = await tagHashOf(earTag);
  const animal = await db.animal.create({
    data: {
      earTag, tagHash, breed, sex,
      birthDate: at(birthDaysAgo),
      chainHead: await genesisHead(tagHash),
      originOrgId: by.id, custodianOrgId: by.id, registeredById: by.userId,
    },
  });
  await append(animal.id, by, "ANIMAL_REGISTERED", at(birthDaysAgo - 5), { earTag, breed, sex, birthDate: at(birthDaysAgo).toISOString().slice(0, 10) }, true);
  return animal.id;
}

async function append(animalId: string, by: Org, type: TraceEventType, occurredAt: Date, raw: Record<string, unknown>, system = false) {
  const animal = await db.animal.findUniqueOrThrow({ where: { id: animalId } });
  const payload = system ? raw : payloadSchema(type).parse(raw);
  const history = await db.traceEvent.findMany({ where: { animalId }, orderBy: { index: "asc" } });
  const receiver = transfersCustody(type)
    ? await db.organization.findUniqueOrThrow({ where: { id: String(payload.receiverOrganizationId) } })
    : null;
  const stage = animal.stage as TraceStage;
  const { errors, flags } = evaluateRules({
    type, stage, occurredAt, payload,
    history: history.map((h) => ({ type: h.type, occurredAt: h.occurredAt, payload: h.payload as Record<string, unknown> })),
    receiverKind: receiver?.kind,
  });
  if (errors.length) throw new Error(`${type}: ${errors.join(",")}`);
  const next = nextStage(type, stage, { receiverKind: receiver?.kind });
  const custodian = receiver?.id ?? animal.custodianOrgId;
  const hash = await eventHashOf({
    tagHash: animal.tagHash, index: animal.eventCount, type, stage, nextStage: next,
    occurredAt: occurredAt.toISOString(), organizationId: by.id, custodianOrgId: custodian, payload,
  });
  const head = await chainHead(animal.chainHead, hash);
  await db.$transaction(async (tx) => {
    const ev = await tx.traceEvent.create({
      data: {
        animalId, index: animal.eventCount, type, stage, nextStage: next, payload: payload as Prisma.InputJsonObject,
        occurredAt, hash, prevHead: animal.chainHead, head, flags,
        organizationId: by.id, organizationName: by.name, recordedById: by.userId, recordedByName: by.userName,
        custodianOrgId: custodian, idempotencyKey: crypto.randomUUID(),
      },
    });
    await tx.animal.update({ where: { id: animalId }, data: { eventCount: { increment: 1 }, chainHead: head, stage: next, custodianOrgId: custodian } });
    if (type === "PACKAGING") {
      await tx.package.create({
        data: {
          code: "TL-DEMO-0001", animalId, eventId: ev.id, cut: String(payload.cut), weightKg: String(payload.weightKg),
          units: Number(payload.units), packedAt: occurredAt, expiresAt: new Date(`${String(payload.expiresAt)}T00:00:00Z`),
        },
      });
    }
  });
}

async function main() {
  const ranch = await org("Rancho El Mezquite", "RANCH", "rancho@tlachia.dev", "Lucía Ramírez", "Sonora", "UPP-26-001-0042");
  await org("Transportes del Norte", "TRANSPORT", "transporte@tlachia.dev", "Mario Celaya", "Sonora", "SCT-889");
  const tif = await org("Rastro TIF 312", "SLAUGHTERHOUSE", "rastro@tlachia.dev", "Dra. Elena Ruiz", "Sonora", "TIF-312");
  const packer = await org("Empacadora Sierra", "PACKER", "empaque@tlachia.dev", "Jorge Méndez", "Chihuahua", "TIF-415");
  const retail = await org("Carnicería La Hacienda", "RETAIL", "tienda@tlachia.dev", "Ana Torres", "CDMX", "RFC-CLH-210101");
  await org("Inspección SENASICA (demo)", "REGULATOR", "auditor@tlachia.dev", "Auditor Demo", "CDMX", "SENASICA");

  await register(ranch, "2600123456", "Angus", "FEMALE", 420);
  await register(ranch, "2600123457", "Brahman", "MALE", 380);

  const id = await register(ranch, "2600123458", "Charolais", "MALE", 610);
  const animal = await db.animal.findUniqueOrThrow({ where: { id } });
  if (animal.eventCount > 1) return;

  await append(id, ranch, "FEATURES_RECORDED", at(560), { weightKg: 210, bodyCondition: 5, coat: "Crema" });
  await append(id, ranch, "VACCINATION", at(540), { vaccine: "Clostridiales 8 vías", batch: "CL-2291", doseMl: 5, route: "SC", vetLicense: "MVZ-77812" });
  await append(id, ranch, "FEEDING", at(300), { feedType: "MIXED", product: "Ración engorda 14% PC", quantityKg: 2400, periodStart: at(330).toISOString().slice(0, 10), periodEnd: at(240).toISOString().slice(0, 10) });
  await append(id, ranch, "TREATMENT", at(120), { diagnosis: "Neumonía leve", drug: "Oxitetraciclina LA", doseMl: 20, route: "IM", durationDays: 3, withdrawalDays: 28, vetLicense: "MVZ-77812" });
  await append(id, ranch, "WEIGHING", at(10), { weightKg: 548.5, method: "SCALE" });
  await append(id, ranch, "TRANSPORT_PICKUP", at(3), { origin: "Rancho El Mezquite, Cajeme", destination: "Rastro TIF 312, Hermosillo", movementPermit: "REEMO-55-9921", plate: "SON-44-21", driver: "Mario Celaya", temperatureC: 24 });
  await append(id, ranch, "TRANSPORT_DELIVERY", at(3), { receiverOrganizationId: tif.id, arrivalCondition: "GOOD", temperatureC: 26 });
  await append(id, tif, "SLAUGHTER", at(2), { tifNumber: "TIF-312", inspector: "Dra. Elena Ruiz", liveWeightKg: 545, stunning: "CAPTIVE_BOLT", slaughteredAt: at(2).toISOString() });
  await append(id, tif, "CARCASS_GRADING", at(2), { carcassWeightKg: 332, grade: "SELECTA", fatCover: "MEDIUM", ph: 5.6, temperatureC: 3 });
  await append(id, tif, "COLD_STORAGE", at(2), { chamber: "C-04", temperatureC: 1.5, enteredAt: at(2).toISOString() });
  await append(id, tif, "DISPATCH", at(1.5), { receiverOrganizationId: packer.id, plate: "REF-1200", sealNumber: "S-88213", temperatureC: 2 });
  await append(id, packer, "RECEPTION", at(1.4), { receivedWeightKg: 331, temperatureC: 2.5, sealIntact: true });
  await append(id, packer, "DEBONING", at(1.3), { inputKg: 331, boneKg: 62 });
  await append(id, packer, "MEAT_YIELD", at(1.3), { inputKg: 331, outputKg: 238 });
  await append(id, packer, "PACKAGING", at(1.2), { cut: "RIBEYE", packageType: "VACUUM", units: 24, weightKg: 9.6, expiresAt: new Date(Date.now() + 21 * DAY).toISOString().slice(0, 10) });
  await append(id, packer, "DISPATCH", at(1), { receiverOrganizationId: retail.id, plate: "REF-0910", temperatureC: 6 });
  await append(id, retail, "RECEPTION", at(0.8), { receivedWeightKg: 9.6, temperatureC: 3, sealIntact: true });
  await append(id, retail, "DISPLAY", at(0.7), { displayCase: "Vitrina 2", temperatureC: 2 });

  console.log("Seed OK — users: rancho@ / transporte@ / rastro@ / empaque@ / tienda@ / auditor@tlachia.dev · password: tlachia-demo · QR: TL-DEMO-0001");
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void db.$disconnect());
