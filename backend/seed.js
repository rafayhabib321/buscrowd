// Seed script: fills MongoDB with the BusCrowd demo data.
// Run with:  npm run seed
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Stop = require("./models/Stop");
const Route = require("./models/Route");
const Bus = require("./models/Bus");
const User = require("./models/User");
const Update = require("./models/Update");

const DEMO_PASSWORD = "demo1234";

const stopsData = [
  { name: "Saddar", lat: 24.8607, lng: 67.01 },
  { name: "Numaish", lat: 24.8731, lng: 67.0336 },
  { name: "Nursery", lat: 24.8645, lng: 67.0636 },
  { name: "Drigh Road", lat: 24.8927, lng: 67.0866 },
  { name: "Star Gate", lat: 24.8913, lng: 67.1281 },
  { name: "Shah Faisal", lat: 24.887, lng: 67.156 },
  { name: "Malir Halt", lat: 24.8928, lng: 67.1996 },
  { name: "Tower", lat: 24.8478, lng: 67.0089 },
  { name: "Liaquatabad", lat: 24.904, lng: 67.043 },
  { name: "Nipa", lat: 24.915, lng: 67.078 },
  { name: "Gulshan Chowrangi", lat: 24.921, lng: 67.099 },
];

const routesData = [
  { code: "R1", origin: "Saddar", destination: "Malir", headsign: "Towards Malir",
    stops: ["Saddar", "Numaish", "Nursery", "Drigh Road", "Star Gate", "Shah Faisal", "Malir Halt"] },
  { code: "R2", origin: "Tower", destination: "Gulshan", headsign: "Towards Gulshan",
    stops: ["Tower", "Numaish", "Liaquatabad", "Nipa", "Gulshan Chowrangi"] },
  { code: "R7", origin: "Saddar", destination: "Malir", headsign: "Towards Malir",
    stops: ["Saddar", "Numaish", "Drigh Road", "Shah Faisal", "Malir Halt"] },
  { code: "R9", origin: "Saddar", destination: "Malir", headsign: "Towards Malir",
    stops: ["Saddar", "Nursery", "Star Gate", "Malir Halt"] },
];

const busesData = [
  { code: "BUS-101", route: "R1" },
  { code: "BUS-103", route: "R1" },
  { code: "BUS-207", route: "R2" },
  { code: "BUS-212", route: "R2" },
  { code: "BUS-715", route: "R7" },
  { code: "BUS-901", route: "R9" },
];

const adminData = { name: "Admin", email: "admin@buscrowd.demo" };

const conductorsData = [
  { name: "Ahmed Khan", email: "ahmed@buscrowd.demo", bus: "BUS-103" },
  { name: "Imran Shah", email: "imran@buscrowd.demo", bus: "BUS-101" },
  { name: "Hina Farooq", email: "hina@buscrowd.demo", bus: "BUS-207" },
  { name: "Kamran Ali", email: "kamran@buscrowd.demo", bus: "BUS-212" },
  { name: "Zain Malik", email: "zain@buscrowd.demo", bus: "BUS-715" },
  { name: "Noman Raza", email: "noman@buscrowd.demo", bus: "BUS-901" },
];

// [bus, level, near stop, minutes ago]
const updatesData = [
  ["BUS-101", "empty", "Numaish", 2],
  ["BUS-103", "full", "Nursery", 5],
  ["BUS-103", "half", "Saddar", 35],
  ["BUS-207", "half", "Liaquatabad", 4],
  ["BUS-212", "overloaded", "Nipa", 47],
  ["BUS-715", "half", "Drigh Road", 8],
  ["BUS-901", "empty", "Star Gate", 40],
];

async function seed() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing in backend/.env");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  const stopId = {};
  for (const s of stopsData) {
    const doc = await Stop.findOneAndUpdate({ name: s.name }, s, { upsert: true, returnDocument: "after" });
    stopId[s.name] = doc._id;
  }
  console.log(`Stops:   ${Object.keys(stopId).length}`);

  const routeId = {};
  for (const r of routesData) {
    const data = { ...r, stops: r.stops.map((n) => stopId[n]), active: true };
    const doc = await Route.findOneAndUpdate({ code: r.code }, data, { upsert: true, returnDocument: "after" });
    routeId[r.code] = doc._id;
  }
  console.log(`Routes:  ${Object.keys(routeId).length}`);

  const busId = {};
  for (const b of busesData) {
    const route = routesData.find((r) => r.code === b.route);
    const data = { code: b.code, route: routeId[b.route], direction: route.headsign };
    const doc = await Bus.findOneAndUpdate({ code: b.code }, data, { upsert: true, returnDocument: "after" });
    busId[b.code] = doc._id;
  }
  console.log(`Buses:   ${Object.keys(busId).length}`);

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  await User.findOneAndUpdate(
    { email: adminData.email },
    { name: adminData.name, password: hash, role: "admin", status: "approved", assignedBus: null },
    { upsert: true }
  );
  const conductorId = {};
  for (const c of conductorsData) {
    const doc = await User.findOneAndUpdate(
      { email: c.email },
      { name: c.name, password: hash, role: "conductor", status: "approved", assignedBus: busId[c.bus] },
      { upsert: true, returnDocument: "after" }
    );
    conductorId[c.bus] = doc._id;
  }
  console.log(`Users:   1 admin + ${conductorsData.length} approved conductors`);

  const pendingCount = await User.countDocuments({ status: "pending" });
  if (pendingCount === 0) {
    await User.create({
      name: "Bilal Raza", email: "bilal@buscrowd.demo", password: hash,
      role: "conductor", status: "pending", requestedBus: busId["BUS-207"],
    });
    console.log("Pending: created 1 test conductor (bilal@buscrowd.demo)");
  } else {
    console.log(`Pending: kept ${pendingCount} existing pending conductor(s)`);
  }

  await Update.deleteMany({ conductor: { $in: Object.values(conductorId) } });
  for (const [bus, level, stop, minsAgo] of updatesData) {
    await Update.create({
      bus: busId[bus], level, nearStop: stopId[stop], conductor: conductorId[bus],
      createdAt: new Date(Date.now() - minsAgo * 60000),
    });
  }
  console.log(`Updates: ${updatesData.length}`);

  console.log(`\nDone. Demo login password for every seeded account: ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});