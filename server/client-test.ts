import path from "path";
import https from "https";
import fs from "fs";

const certPath = path.resolve(process.cwd(), "certs");

const makeRequest = (useCert: boolean, label: string) => {
  console.log(`\n========== ${label} ==========\n`);

  const options: https.RequestOptions = {
    hostname: "localhost",
    port: 4000,
    path: "/secure",
    method: "GET",
  };

  // ✅ add cert ONLY if requested
  if (useCert) {
    options.key = fs.readFileSync(path.join(certPath, "client.key"));
    options.cert = fs.readFileSync(path.join(certPath, "client.crt"));
    options.ca = fs.readFileSync(path.join(certPath, "ca.crt"));
  }

  const req = https.request(options, (res) => {
    let data = "";

    res.on("data", (chunk) => (data += chunk));
    res.on("end", () => {
      console.log("STATUS:", res.statusCode);
      console.log("RESPONSE:", data);
    });
  });

  req.on("error", (err) => {
    console.log("ERROR:", err.message);
  });

  req.end();
};

// 1️⃣ SUCCESS CASE (with mTLS cert)
makeRequest(true, "SUCCESS (WITH CLIENT CERT)");

// 2️⃣ FAILURE CASE (NO cert → should fail handshake)
setTimeout(() => {
  makeRequest(false, "FAILURE (NO CLIENT CERT)");
}, 1000);
