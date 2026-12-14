self.addEventListener("push",event=>{
 let data={};try{data=event.data?event.data.json():{}}catch(_){data={body:event.data?.text()||""}}
 const title=data.title||"NEXO";
 event.waitUntil(self.registration.showNotification(title,{
  body:data.body||"Você tem uma atualização financeira.",
  icon:"./icon-180.png",
  badge:"./icon-180.png",
  tag:data.tag||"nexo-update",
  data:{url:data.url||"./"},
  vibrate:[120,60,120],
  renotify:false
 }));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||"./",self.location.origin).href;
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
  for(const client of list){if(new URL(client.url).origin===self.location.origin){client.focus();if("navigate" in client)client.navigate(target);return;}}
  return clients.openWindow(target);
 }));
});
self.addEventListener("install",event=>self.skipWaiting());
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
