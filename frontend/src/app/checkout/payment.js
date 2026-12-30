let sdk;
export async function pay(payment){
  if (!navigator.onLine) throw new Error("Reconnect to start payment.");
  if (!payment.keyId || (!payment.keyId.startsWith("rzp_test_") && !payment.keyId.startsWith("rzp_live_")) || payment.isTestStub) {
    throw new Error("Payment gateway unavailable");
  }
  const isLive = payment.keyId.startsWith("rzp_live_");
  if(!window.Razorpay){
    sdk??=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://checkout.razorpay.com/v1/checkout.js";
      const fail=()=>{
        clearTimeout(timer);
        script.remove();
        sdk=null;
        reject(new Error("Could not load Razorpay. Retry payment."));
      };
      const timer=setTimeout(fail,30000);
      script.onload=()=>{
        clearTimeout(timer);
        if(!window.Razorpay)return fail();
        resolve();
      };
      script.onerror=fail;
      document.head.append(script);
    });
    await sdk;
  }
  return new Promise((resolve,reject)=>{
    const checkout=new window.Razorpay({
      key:payment.keyId,order_id:payment.razorpayOrderId,amount:payment.amount,currency:"INR",
      image: new URL("/icon-192.png", window.location.origin).href,
      name: isLive ? "Hunarloom" : "Hunarloom · Test",handler:resolve,
      // The store owns retries; an SDK retry after rejection loses its success callback.
      retry:{enabled:false},
      modal:{ondismiss:()=>reject(new Error("Checkout closed. Payment has not been confirmed."))}
    });
    checkout.on("payment.failed",()=>{
      reject(new Error("Payment failed. Retry this order before the stock reservation expires."));
      checkout.close();
    });
    if (!navigator.onLine) throw new Error("Reconnect to start payment.");
    checkout.open();
  });
}
