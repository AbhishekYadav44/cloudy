import express from 'express';
import cookieParser from 'cookie-parser';

import userRoutes from './routes/userRoutes.js'
import otpRoutes from './routes/otpRoutes.js'

const app = express();

app.use(express.json());
app.use(cookieParser());



app.get('/',(req,res)=>{
  res.send("hi there")
})

app.use('/auth' , userRoutes)
app.use('/otp' , otpRoutes)


app.listen(3000, ()=>{
  console.log('server started!')
});
