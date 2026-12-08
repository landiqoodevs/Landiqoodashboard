/* ============ Landiqoo shared settings (used by the website AND the dashboard) ============
   Leave the Appwrite values empty and:
   - the website shows its built-in portfolio list,
   - the dashboard runs in "Local demo mode" (data stays in your own browser only).
   Fill them in after following appwrite/SETUP.md to connect everything. */
const LQ={
 endpoint:"",               // e.g. "https://fra.cloud.appwrite.io/v1" (Appwrite Console > your project > Settings)
 projectId:"",
 databaseId:"",
 projectsCollectionId:"",   // private: only you can read/write
 portfolioCollectionId:"",  // public read: powers the website's "Our Work" section
 handoffsCollectionId:"",   // private: client handoff pages are served through the function
 functionId:"",             // the "landiqoo-api" function (handoff pages + client emails)
 contactEmail:"landiqoofounders@gmail.com",
 siteUrl:"https://landiqoodevs.github.io/Landiqoo/",  // where handoff.html lives (the main website)
 allowDemo:false            // true = the dashboard may run in browser-only demo mode when not connected
};
const LQ_ON=!!(LQ.endpoint&&LQ.projectId&&LQ.databaseId&&LQ.projectsCollectionId);
