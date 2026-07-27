import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

// Deploys UsernameRegistry with no constructor arguments: it has no owner, no
// fee configuration, and nothing else to parameterize at deploy time.
export default buildModule("UsernameRegistryModule", (m) => {
  const usernameRegistry = m.contract("UsernameRegistry");

  return { usernameRegistry };
});
