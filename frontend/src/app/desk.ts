import {AvailabilityFilters,Filters} from './availability-filters';
import {availabilityQuery,choice,changeDeadline,mutationHeaders,remainingAfter,Slot} from './booking';
import {Week} from './week';
import {Component, inject, signal, ChangeDetectorRef} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {Router,RouterLink,RouterLinkActive,ActivatedRoute} from '@angular/router';
import {Api} from './api';
import {Catalog} from './catalog';
type Row=Record<string,any>;
const DAY=86400000;
export const today=(offset=0)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(new Date(Date.now()+offset*DAY));
export const label:Record<string,string>={PRACTICE:'Práctica',THEORY:'Teoría',MANUAL:'Manual',AUTOMATIC:'Automático',BOOKED:'Reservada',CANCELLED:'Cancelada',ATTENDED:'Asistió',ABSENT:'Ausente',MOVED:'Reprogramación',EVALUATED:'Clase cerrada',REMINDER:'Recordatorio',STUDENT:'Estudiante',ADMIN:'Administración',INSTRUCTOR:'Instructor'};
@Component({imports:[FormsModule,RouterLink,RouterLinkActive,Catalog,Week,AvailabilityFilters],templateUrl:'./desk.html'})
export class Desk {
  api=inject(Api);router=inject(Router);route=inject(ActivatedRoute);cd=inject(ChangeDetectorRef);
  user=this.api.session()!;page=this.router.url.split('?')[0].split('/').pop()!;role=this.user.role;label=label;
  links=this.role==='STUDENT'?[['Inicio','/alumno/inicio'],['Reservar','/alumno/reservar'],['Mi agenda','/alumno/agenda']]:this.role==='ADMIN'?[['Agenda','/admin/agenda'],['Catálogos','/admin/catalogos'],['Indicadores','/admin/indicadores']]:[['Mi agenda','/instructor/agenda']];
  title=this.links.find(l=>l[1]===this.router.url)?.[0]??(this.page==='avisos'?'Avisos':'Cerrar clase');
  date=localStorage.getItem('df-date')??today(1);kind='PRACTICE';transmission='';en='';status=localStorage.getItem('df-status')??'';reason=''; key=''; week=false; showCalendar=false; instructor=''; generation=0;
  agenda:Row[]=[];enrollments:Row[]=[];hours:Row[]=[];slots:Slot[]=[];notices:Row[]=[];roster:Row[]=[];audit:Row[]=[];summary:Row={};
  selected:Slot|null=null;change:Row|null=null;moving:Row|null=null;action='';detail:Row|null=null;reviewStars=5;reviewText='';
  skills=[['PARKING','Estacionamiento'],['SIGNALS','Señalización'],['CONTROL','Control'],['SLOPES','Pendientes'],['OBSERVATION','Observación']];
  busy=signal(false);message=signal('');timer?:ReturnType<typeof setInterval>;eventVersion=0;eventKind='';loaded=false;
  ngOnInit(){void this.connect();this.run(async()=>{await this.load();this.loaded=true;});this.timer=setInterval(()=>{if(!document.hidden&&!this.busy()&&!this.selected&&!this.change&&!this.route.snapshot.params['id'])this.run(()=>this.load(),false);},30000);}
    socket?:WebSocket; retry?:ReturnType<typeof setTimeout>; stopped=false; delay=500;
  async connect(){
    try{
      const {ticket}=await this.api.call<{ticket:string}>('ws-ticket','POST',{});
      if(this.stopped)return;
      const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');this.socket=ws;
      ws.onopen=()=>ws.send(ticket);
      ws.onmessage=e=>{if(e.data==='ready')this.delay=500;if(!document.hidden&&!this.selected&&!this.change&&!this.moving&&!this.route.snapshot.params['id'])this.run(()=>this.load(),false);};
      ws.onclose=()=>this.reconnect();
    }catch{this.reconnect();}
  }
  reconnect(){if(!this.stopped){this.retry=setTimeout(()=>this.connect(),this.delay);this.delay=Math.min(30000,this.delay*2);}}
  ngOnDestroy(){this.stopped=true;clearInterval(this.timer);clearTimeout(this.retry);this.socket?.close();}
  fmt(t:string){return new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'}).format(new Date(t));}
  async run(fn:()=>Promise<void>,reset=true){if(this.busy())return;this.busy.set(true);if(reset)this.message.set('');try{await fn();}catch(e){this.message.set((e as Error).message);}finally{this.busy.set(false);this.cd.markForCheck();}}
  async load(){
    if(this.page==='catalogos')return;
    if(this.page==='avisos'){this.notices=await this.api.call('notifications');return;}
    if(this.page==='indicadores'){const q=new URLSearchParams({from:today(-7)+'T00:00:00-05:00',to:today(1)+'T00:00:00-05:00'});this.summary=await this.api.call('reports/summary?'+q);this.audit=await this.api.call('audit');return;}
    if(this.role==='STUDENT'){this.enrollments=await this.api.call('me/enrollments');if(!this.en)this.en=this.enrollments[0]?.['id']??'';if(this.en)this.hours=await this.api.call('enrollments/'+this.en+'/progress');}
    if(this.page==='reservar'){this.teachers=await this.api.call('availability/instructors');await this.search();return;}
    this.agenda=await this.api.call('agenda'+(this.page==='agenda'&&this.status?'?status='+this.status:''));
    const event=this.route.snapshot.params['id'];if(event){const b=this.agenda.find(r=>r['eventId']===event);this.eventKind=b?.['kind'];this.eventVersion=b?.['eventVersion'];this.roster=(await this.api.call<Row[]>('events/'+event+'/roster')).map(r=>({...r,mark:'',comments:'',scores:{}}));}
  }
  async search(){
    const generation=++this.generation;this.selected=null;if(!this.en){this.slots=[];return;}
    localStorage.setItem('df-date',this.date);
    const q=availabilityQuery(this.en,this.kind,this.date,this.week,this.transmission,this.instructor,this.moving?.['id']);
    const slots=await this.api.call<Slot[]>('availability?'+q);if(generation===this.generation)this.slots=slots;
  }
  choose(slot:Slot){this.selected=slot;this.key=crypto.randomUUID();this.message.set('');}
  headers(b?:Row){return mutationHeaders(this.key,b?.['version']);}
  remaining(){return remainingAfter(Number(this.hours.find(h=>h['kind']===this.kind)?.['available']??0),!!this.moving);}
  cutoff(t:string){return this.fmt(changeDeadline(t));}
  filtered(f:Filters){Object.assign(this,f);void this.filter();}
  async reserve(){
    if(!this.selected)return;const r=this.selected;
    const c=choice(this.en,this.kind,r);
    try{if(this.moving)await this.api.call('bookings/'+this.moving['id']+'/move','POST',{reason:this.reason,destination:c},this.headers(this.moving));else await this.api.call('bookings','POST',c,this.headers());
    this.moving=null;this.message.set('Reserva confirmada. Puedes verla en tu agenda.');await this.load();}
    catch(e){if((e as Error).message.includes('disponible'))await this.search();throw e;}
  }
  begin(b:Row,action:string){this.change=b;this.action=action;this.reason='';this.key=crypto.randomUUID();setTimeout(()=>document.getElementById('reason')?.focus());}
  teachers:Row[]=[]; async filter(){try{await this.search();}catch(e){this.message.set((e as Error).message);}this.cd.markForCheck();}
  async confirmChange(){
    const b=this.change!;if(this.action==='Mover'){this.moving=b;this.en=b['enrollmentId'];this.kind=b['kind'];this.change=null;await this.search();return;}
    await this.api.call('bookings/'+b['id']+'/cancel','POST',{reason:this.reason},this.headers(b));this.change=null;await this.load();this.message.set('Reserva cancelada.');
  }
  async close(){const marks=this.roster.map(r=>({bookingId:r['id'],present:r['mark']==='yes',...(r['mark']==='yes'&&this.eventKind==='PRACTICE'?{comments:r['comments'],scores:r['scores']}:{})}));
    if(this.roster.some(r=>!r['mark']))throw Error('Indica la asistencia de cada persona.');
    await this.api.call('events/'+this.route.snapshot.params['id']+'/close','POST',{marks},{'Idempotency-Key':crypto.randomUUID(),'If-Match':'"'+this.eventVersion+'"'});
    await this.router.navigateByUrl('/instructor/agenda');}
  async read(n:Row){await this.api.call('notifications/'+n['id'],'PATCH');await this.load();}
  async inspect(b:Row){this.detail={...b};if(b['status']==='ATTENDED'&&b['kind']==='PRACTICE')this.detail['evaluation']=await this.api.call('bookings/'+b['id']+'/evaluation');}
  async review(){await this.api.call('bookings/'+this.detail!['id']+'/review','POST',{stars:this.reviewStars,comment:this.reviewText});this.message.set('Reseña guardada.');this.detail=null;}
  reload(){localStorage.setItem('df-status',this.status);this.run(()=>this.load());}
  async exit(){await this.api.logout();await this.router.navigateByUrl('/acceso');}
}


