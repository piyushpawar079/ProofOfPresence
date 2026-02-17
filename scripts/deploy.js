const hre = require("hardhat");

async function main() {
  console.log("Deploying AttendanceSystem contract...");

  const AttendanceSystem = await hre.ethers.getContractFactory("AttendanceSystem");
  const attendanceSystem = await AttendanceSystem.deploy();

  await attendanceSystem.waitForDeployment();

  const address = await attendanceSystem.getAddress();
  
  console.log(`AttendanceSystem deployed to: ${address}`);
  
  const fs = require("fs");
  const contractsDir = __dirname + "/../frontend/src/contracts";

  if (!fs.existsSync(contractsDir)) {
    fs.mkdirSync(contractsDir, { recursive: true });
  }

  fs.writeFileSync(
    contractsDir + "/contract-address.json",
    JSON.stringify({ AttendanceSystem: address }, undefined, 2)
  );

  const AttendanceSystemArtifact = await hre.artifacts.readArtifact("AttendanceSystem");

  fs.writeFileSync(
    contractsDir + "/AttendanceSystem.json",
    JSON.stringify(AttendanceSystemArtifact, null, 2)
  );

  console.log("Contract address and ABI saved to frontend!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });