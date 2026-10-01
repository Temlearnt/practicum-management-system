import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("==================================================");
  console.log("Deploying PraktikumChain contracts with account:", deployer.address);
  console.log("==================================================");

  // 1. Deploy PracticumManager
  console.log("Deploying PracticumManager...");
  const PracticumManager = await ethers.getContractFactory("PracticumManager");
  const practicumManager = await PracticumManager.deploy(deployer.address);
  await practicumManager.waitForDeployment();
  const practicumManagerAddr = await practicumManager.getAddress();
  console.log("PracticumManager deployed to:", practicumManagerAddr);

  // 2. Deploy RegistrationManager
  console.log("Deploying RegistrationManager...");
  const RegistrationManager = await ethers.getContractFactory("RegistrationManager");
  const registrationManager = await RegistrationManager.deploy(deployer.address, practicumManagerAddr);
  await registrationManager.waitForDeployment();
  const registrationManagerAddr = await registrationManager.getAddress();
  console.log("RegistrationManager deployed to:", registrationManagerAddr);

  // 3. Deploy GradeRegistry
  console.log("Deploying GradeRegistry...");
  const GradeRegistry = await ethers.getContractFactory("GradeRegistry");
  const gradeRegistry = await GradeRegistry.deploy(deployer.address);
  await gradeRegistry.waitForDeployment();
  const gradeRegistryAddr = await gradeRegistry.getAddress();
  console.log("GradeRegistry deployed to:", gradeRegistryAddr);

  // 4. Deploy CertificateSBT
  console.log("Deploying CertificateSBT...");
  const CertificateSBT = await ethers.getContractFactory("CertificateSBT");
  const certificateSBT = await CertificateSBT.deploy(deployer.address);
  await certificateSBT.waitForDeployment();
  const certificateSBTAddr = await certificateSBT.getAddress();
  console.log("CertificateSBT deployed to:", certificateSBTAddr);

  // 5. Deploy CampusToken
  console.log("Deploying CampusToken...");
  const CampusToken = await ethers.getContractFactory("CampusToken");
  const campusToken = await CampusToken.deploy(deployer.address);
  await campusToken.waitForDeployment();
  const campusTokenAddr = await campusToken.getAddress();
  console.log("CampusToken deployed to:", campusTokenAddr);

  console.log("\n==================================================");
  console.log("DEPLOYMENT COMPLETE!");
  console.log("Updating root .env with contract addresses...");
  console.log("==================================================");

  // Update root .env
  const rootEnvPath = path.resolve(__dirname, "../../.env");
  if (fs.existsSync(rootEnvPath)) {
    let envContent = fs.readFileSync(rootEnvPath, "utf-8");
    const replacements: Record<string, string> = {
      CONTRACT_PRACTICUM_MANAGER: practicumManagerAddr,
      CONTRACT_REGISTRATION_MANAGER: registrationManagerAddr,
      CONTRACT_GRADE_REGISTRY: gradeRegistryAddr,
      CONTRACT_CERTIFICATE_SBT: certificateSBTAddr,
      CONTRACT_CAMPUS_TOKEN: campusTokenAddr,
      NEXT_PUBLIC_CONTRACT_PRACTICUM_MANAGER: practicumManagerAddr,
      NEXT_PUBLIC_CONTRACT_REGISTRATION_MANAGER: registrationManagerAddr,
      NEXT_PUBLIC_CONTRACT_GRADE_REGISTRY: gradeRegistryAddr,
      NEXT_PUBLIC_CONTRACT_CERTIFICATE_SBT: certificateSBTAddr,
      NEXT_PUBLIC_CONTRACT_CAMPUS_TOKEN: campusTokenAddr,
    };

    for (const [key, val] of Object.entries(replacements)) {
      const regex = new RegExp(`^${key}=.*$`, "m");
      if (regex.test(envContent)) {
        envContent = envContent.replace(regex, `${key}=${val}`);
      } else {
        envContent += `\n${key}=${val}`;
      }
    }

    fs.writeFileSync(rootEnvPath, envContent, "utf-8");
    console.log("Root .env updated successfully!");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
