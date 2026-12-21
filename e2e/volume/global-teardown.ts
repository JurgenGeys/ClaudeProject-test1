import { writeE2eReport } from "./support";

/** Turns what the specs recorded into one table (and into the summary of the CI job). */
export default function globalTeardown(): void {
  writeE2eReport();
}
