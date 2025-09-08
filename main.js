import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";
import { randomItem, randomIntBetween } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";
import { readFileSync, readdirSync } from "fs";

// --- Load Configurations ---
const config = JSON.parse(open("./config.json"));

// --- Load Payloads from Folder ---
const payloadFiles = new SharedArray("payloads", function () {
  const folder = "./payloads"; // put your xml/json files here
  const files = readdirSync(folder);
  return files.map((f) => {
    return {
      name: f,
      content: open(`${folder}/${f}`),
      type: f.endsWith(".json") ? "application/json" : "application/xml",
    };
  });
});

// --- k6 Options ---
export const options = {
  vus: config.vus || 5,
  duration: config.duration || "30s",
};

// --- Test Execution ---
export default function () {
  // Random GET request
  if (Math.random() < config.getProbability) {
    let res = http.get(`${config.baseUrl}${randomItem(config.endpoints)}`);
    check(res, { "status is 200": (r) => r.status === 200 });
  } else {
    // Random POST request with payload
    const payload = randomItem(payloadFiles);
    let res = http.post(
      `${config.baseUrl}${randomItem(config.postEndpoints)}`,
      payload.content,
      { headers: { "Content-Type": payload.type } }
    );
    check(res, { "status is 200 or 201": (r) => r.status === 200 || r.status === 201 });
  }

  // Add random sleep between requests
  sleep(randomIntBetween(config.minSleep, config.maxSleep));
}
