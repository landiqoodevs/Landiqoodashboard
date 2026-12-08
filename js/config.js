/* ============ Landiqoo shared settings (used by the website AND the dashboard) ============
   Leave the Appwrite values empty and:
   - the website shows its built-in portfolio list,
   - the dashboard runs in "Local demo mode" (data stays in your own browser only).
   Fill them in after following appwrite/SETUP.md to connect everything. */

/* Landiqoo shared settings */
const LQ = {
  endpoint:"https://sgp.cloud.appwrite.io/v1",
  projectId: "6b178c64002c8707e805",
  databaseId: "landiqoo-db",

  projectsCollectionId: "projects",
  portfolioCollectionId: "portfolio",
  handoffsCollectionId: "handoffs",

  functionId: "landiqoo-api",

  contactEmail: "landiqoofounders@gmail.com",
  siteUrl: "https://landiqoodevs.github.io/Landiqoo/",

  allowDemo: false
};

const LQ_ON = !!(
  LQ.endpoint &&
  LQ.projectId &&
  LQ.databaseId &&
  LQ.projectsCollectionId
);
