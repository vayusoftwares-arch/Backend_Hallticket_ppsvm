import app from "./index.js"
import connectDB from "./config/db.js"


const PORT = process.env.PORT || 4848;
app.listen(PORT,()=>{
    connectDB()
    console.log("Server is running Successfully on port 4848.....")
})