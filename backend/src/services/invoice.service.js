import PDFDocument from "pdfkit";
import AppError from "../utils/AppError.js";

const inr = value => "INR " + (value/100).toFixed(2);
const address = a => [a.fullName,a.streetLine1,a.streetLine2,a.city,a.state,a.postalCode,a.country].filter(Boolean).join(", ");

export function downloadInvoice(order,res) {
  const {invoice,pricing:p,items}=order;
  if (!invoice?.number || !invoice.issuedAt) throw new AppError("Invoice not issued",404);
  const name="Hunarloom (fictional demo seller)";
  const location="Sample address, India";
  const pdf=new PDFDocument({size:"A4",margin:48,info:{Title:"Hunarloom - "+invoice.number,Author:"Hunarloom"}});
  res.set("Cache-Control","private, no-store");
  res.attachment("invoice-"+order.orderNumber+".pdf");
  pdf.pipe(res);
  pdf.fillColor("#B85D3B").font("Helvetica-Bold").fontSize(24).text("Hunarloom").moveDown(.25);
  pdf.fillColor("#1F1B18").font("Helvetica").fontSize(22).text("DEMO RECEIPT - NOT A TAX INVOICE").moveDown(.5);
  pdf.fontSize(11).text(invoice.number+"   |   "+new Date(invoice.issuedAt).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"}))
    .text("Order: "+order.orderNumber).moveDown()
    .text(name).text(location).moveDown()
    .text("Bill to: "+address(order.billingAddress)).text("Ship to: "+address(order.shippingAddress))
    .text("Place of supply: "+order.shippingAddress.state).moveDown();
  for(const item of items){
    if(pdf.y>670)pdf.addPage();
    pdf.font("Helvetica-Bold").text([item.name,item.variantLabel,item.sku].filter(Boolean).join(" / "));
    pdf.font("Helvetica").text(item.quantity+" x "+inr(item.price)+"     Line total "+inr(item.lineTotal))
      .text("Discount "+inr(item.discount)+"     GST "+item.taxRate+"%: "+inr(item.taxAmount)).moveDown();
  }
  if(pdf.y>590)pdf.addPage();
  pdf.text("Prices "+(p.taxInclusive?"include":"exclude")+" GST").moveDown(.5);
  for(const [label,value] of Object.entries({Subtotal:p.itemsSubtotal,Discount:p.discountTotal,Delivery:p.shippingFee,
    "Gift wrap":p.giftWrapFee,CGST:p.taxBreakup.cgst,SGST:p.taxBreakup.sgst,IGST:p.taxBreakup.igst,"Total GST":p.taxTotal})){
    pdf.text(label+": "+inr(value),{align:"right"});
  }
  pdf.font("Helvetica-Bold").fontSize(14).text("Total: "+inr(p.grandTotal),{align:"right"});
  pdf.end();
}
