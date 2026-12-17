// Explicit opt-in, read-only gateway checks. Never load or change application data.
import "dotenv/config";
import { getRazorpayClient } from "../src/services/payment.service.js";

const client=getRazorpayClient();
if(!client || process.env.NODE_ENV!=="development"){
  console.error("Set development mode and Razorpay test credentials in backend/.env.");
  process.exitCode=1;
}else{
  const now=new Date();
  for(const [name,check] of [
    ["Orders",()=>client.orders.all({count:1})],
    ["Payments",()=>client.payments.all({count:1})],
    ["Refunds",()=>client.refunds.all({count:1})],
    ["Settlement report",()=>client.settlements.reports({year:now.getUTCFullYear(),month:now.getUTCMonth()+1,count:1})],
  ]){
    try{
      const result=await check();
      if(!Array.isArray(result.items))throw new Error();
      console.log(name+": accessible");
    }catch(error){
      console.error(name+": unavailable",Number(error.statusCode)||"network or response error");
      process.exitCode=1;
    }
  }
}
