import express from "express"
import dotenv from "dotenv"
dotenv.config()
import connectdb from "./config/db.js"
import router from "./routes/authRoute.js"

const port=process.env.PORT || 8001

const app=express()
app.use(express.json())
app.use("/",router)
app.get("/",(req,res)=>{
    res.json({message:("Hello from auth")})
})
app.listen(port,()=>{
    console.log(`auth started at ${port}`);
    connectdb()
})

