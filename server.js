// import app from "./index.js"
// import connectDB from "./config/db.js"

// app.get("/health", (req, res) => {
//   res.status(200).json({ ok: true });
// });

// const PORT = process.env.PORT || 4848;
// app.listen(PORT,()=>{
//     connectDB()
//     console.log("Server is running Successfully on port 4848.....")
// })

import app from "./index.js";
import connectDB from "./config/db.js";

app.get("/health", (req, res) => {
  res.status(200).json({ ok: true });
});

const PORT = process.env.PORT || 4848;

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server is running Successfully on port ${PORT}.....`);
  });
}

startServer();
