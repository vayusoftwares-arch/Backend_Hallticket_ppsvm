import app from "./index.js"
import connectDB from "./config/db.js"
app.listen(4848,()=>{
    connectDB()
    console.log("Server is running Successfully on port 4848.....")
})