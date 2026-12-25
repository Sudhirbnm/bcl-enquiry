/* Numbers on KPI cards, one rule for every report (Sumit, 2026-12-25):
   money: ₹ Lac below 1 crore, ₹ Cr from 1 crore. Quantity: plain below 1,000, K from a thousand, Lac from 1 lakh.
   Tables keep one unit for the whole column and do not use these. The exact figure shows on hover. */
(function(){
  const d=(x,n)=>x.toLocaleString('en-IN',{minimumFractionDigits:n,maximumFractionDigits:n});
  const wrap=(t,full)=>`<span title="${full}">${t}</span>`;
  // x in rupees. 0.9995 etc.: the unit moves up as soon as the rounded figure would read 100.0 Lac / 100.0 K / 1,000
  window.kMoney=x=>{
    if(!x||!isFinite(x))return'–';
    const s=x<0?'−':'',a=Math.abs(x);
    return wrap(s+'₹'+(a>=99.95e5?d(a/1e7,2)+' Cr':d(a/1e5,1)+' Lac'),s+'₹'+d(a,0));
  };
  window.kQty=x=>{
    const r=Math.round(x);if(!r||!isFinite(r))return'–';
    const s=r<0?'−':'',a=Math.abs(r);
    return a<1000?s+d(a,0):wrap(s+(a>=99950?d(a/1e5,2)+' Lac':d(a/1e3,1)+'K'),s+d(a,0));
  };
})();
