(function(){
  var DOCTORS=[
    {id:1,name:"Dr. Ananya Kulkarni",spec:"General physician",exp:12,fee:500},
    {id:2,name:"Dr. Rohan Deshmukh",spec:"Cardiologist",exp:15,fee:900},
    {id:3,name:"Dr. Meera Iyer",spec:"Dermatologist",exp:9,fee:700},
    {id:4,name:"Dr. Sameer Patil",spec:"Pediatrician",exp:11,fee:600},
    {id:5,name:"Dr. Farah Sheikh",spec:"Orthopedist",exp:14,fee:800},
    {id:6,name:"Dr. Vikram Joshi",spec:"General physician",exp:7,fee:450}
  ];
  var TIMES=["09:00","09:30","10:00","10:30","11:00","11:30","14:00","14:30","15:00","15:30","16:00","16:30"];
  var appts=[],spec="All",sel={doc:null,date:null,time:null};
  var $=function(id){return document.getElementById(id)};

  function load(){try{appts=JSON.parse(localStorage.getItem("appts")||"[]")}catch(e){appts=[]}}
  function save(){try{localStorage.setItem("appts",JSON.stringify(appts))}catch(e){}}
  function show(v){["viewBrowse","viewBook","viewMine"].forEach(function(x){$(x).classList.toggle("hidden",x!==v)});window.scrollTo(0,0)}
  function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
  function pretty(s){var p=s.split("-");return new Date(p[0],p[1]-1,p[2]).toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}
  function initials(n){return n.replace("Dr. ","").split(" ").map(function(w){return w[0]}).join("")}
  function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e}

  // A slot is taken if it's already booked, or (simulated) by a stable pseudo-random rule
  function taken(doc,date,time){
    if(appts.some(function(a){return a.docId===doc.id&&a.date===date&&a.time===time}))return true;
    var n=0,s=doc.id+date+time;for(var i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))%97;
    return n%4===0;
  }

  function renderChips(){
    var box=$("chips");box.innerHTML="";
    ["All"].concat(DOCTORS.map(function(d){return d.spec}).filter(function(v,i,a){return a.indexOf(v)===i})).forEach(function(s){
      var b=el("button","chip",s);b.type="button";b.setAttribute("aria-pressed",String(s===spec));
      b.onclick=function(){spec=s;renderChips();renderDocs()};box.appendChild(b);
    });
  }
  function renderDocs(){
    var box=$("docs");box.innerHTML="";
    DOCTORS.filter(function(d){return spec==="All"||d.spec===spec}).forEach(function(d){
      var c=el("article","doc");
      c.appendChild(el("div","avatar",initials(d.name)));
      c.appendChild(el("h3",null,d.name));
      c.appendChild(el("div",null,d.spec));
      c.appendChild(el("small",null,d.exp+" years’ experience · ₹"+d.fee+" per visit"));
      var b=el("button","btn","Book a time");b.type="button";b.onclick=function(){openBooking(d)};
      c.appendChild(b);box.appendChild(c);
    });
  }
  function openBooking(d){
    sel={doc:d,date:null,time:null};
    $("bookTitle").textContent=d.name;
    $("bookSub").textContent=d.spec+" · ₹"+d.fee+" per visit";
    $("err").textContent="";
    var days=$("days");days.innerHTML="";
    for(var i=1;i<=7;i++){
      var dt=new Date();dt.setDate(dt.getDate()+i);
      if(dt.getDay()===0)continue; // clinic closed on Sundays
      (function(dt){
        var s=iso(dt),b=el("button","day");b.type="button";b.setAttribute("aria-pressed","false");
        b.appendChild(document.createTextNode(dt.toLocaleDateString("en-IN",{weekday:"short"})));
        b.appendChild(el("b",null,String(dt.getDate())));
        b.appendChild(document.createTextNode(dt.toLocaleDateString("en-IN",{month:"short"})));
        b.onclick=function(){sel.date=s;sel.time=null;[].forEach.call(days.children,function(x){x.setAttribute("aria-pressed","false")});b.setAttribute("aria-pressed","true");renderSlots()};
        days.appendChild(b);
      })(dt);
    }
    renderSlots();show("viewBook");
  }
  function renderSlots(){
    var box=$("slots");box.innerHTML="";
    if(!sel.date){box.appendChild(el("span",null,"Pick a date to see open times."));box.lastChild.style.color="var(--muted)";return}
    TIMES.forEach(function(t){
      var b=el("button","slot",t);b.type="button";b.setAttribute("aria-pressed",String(sel.time===t));
      if(taken(sel.doc,sel.date,t)){b.disabled=true;b.title="Already booked"}
      b.onclick=function(){sel.time=t;renderSlots()};box.appendChild(b);
    });
  }
  function confirmBooking(){
    var name=$("pName").value.trim(),phone=$("pPhone").value.trim(),err=$("err");
    if(!sel.date){err.textContent="Pick a date first.";return}
    if(!sel.time){err.textContent="Pick a time slot.";return}
    if(name.length<2){err.textContent="Enter your full name.";return}
    if(!/^[0-9+\-\s]{10,15}$/.test(phone)){err.textContent="Enter a valid phone number with 10 digits or more.";return}
    var a={id:Date.now(),docId:sel.doc.id,docName:sel.doc.name,spec:sel.doc.spec,date:sel.date,time:sel.time,patient:name,phone:phone,reason:$("pReason").value.trim()};
    appts.push(a);save();err.textContent="";
    renderMine("Booked: "+a.docName+" on "+pretty(a.date)+" at "+a.time+".");
    ["pName","pPhone","pReason"].forEach(function(i){$(i).value=""});
  }
  function renderMine(msg){
    var d=$("done");d.classList.toggle("hidden",!msg);d.textContent=msg||"";
    var box=$("list");box.innerHTML="";
    $("navToggle").textContent="My appointments ("+appts.length+")";
    if(!appts.length){box.appendChild(el("p",null,"You have no appointments yet. Choose a doctor to book one."));}
    appts.slice().sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time)}).forEach(function(a){
      var r=el("div","appt"),t=el("div");
      t.appendChild(el("strong",null,a.docName+" · "+a.spec));
      t.appendChild(document.createElement("br"));
      t.appendChild(el("small",null,pretty(a.date)+" at "+a.time+" for "+a.patient));
      var c=el("button","btn alt","Cancel appointment");c.type="button";
      c.onclick=function(){appts=appts.filter(function(x){return x.id!==a.id});save();renderMine("Appointment cancelled.")};
      r.appendChild(t);r.appendChild(c);box.appendChild(r);
    });
    show("viewMine");
  }

  $("back").onclick=$("back2").onclick=function(){show("viewBrowse")};
  $("navToggle").onclick=function(){renderMine("")};
  $("confirm").onclick=confirmBooking;
  load();renderChips();renderDocs();$("navToggle").textContent="My appointments ("+appts.length+")";
})();
