import {Component,ChangeDetectorRef,inject,Input} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Api} from './api';
const schemas:Record<string,string[][]>={
 users:[['displayName','Nombre'],['email','Correo','email'],['role','Perfil','STUDENT|INSTRUCTOR|ADMIN'],['password','Contraseña','password']],
 courses:[['code','Código'],['name','Curso'],['practiceHours','Horas prácticas','number'],['theoryHours','Horas teóricas','number'],['feeCop','Tarifa COP','number']],
 vehicles:[['plate','Placa'],['model','Modelo'],['transmission','Transmisión','MANUAL|AUTOMATIC'],['odometerKm','Kilometraje','number']],
 enrollments:[['studentId','Estudiante','students'],['courseId','Curso','courses']],
 windows:[['instructorId','Instructor','teachers'],['startsAt','Inicio','datetime-local'],['endsAt','Fin','datetime-local'],['repeatWeeks','Semanas','number']],
 blocks:[['instructorId','Instructor','teachers'],['vehicleId','Vehículo','vehicles'],['startsAt','Inicio','datetime-local'],['endsAt','Fin','datetime-local'],['reason','Motivo']],
 'theory-sessions':[['instructorId','Instructor','teachers'],['courseId','Curso','courses'],['startsAt','Inicio','datetime-local'],['capacity','Plazas','number']]
};
type Row=Record<string,any>;
@Component({selector:'df-catalog',imports:[FormsModule],template:`
<section class="panel"><h2>{{instructor?'Disponibilidad':'Gestión de la academia'}}</h2>
<label>Sección<select [(ngModel)]="type" (change)="reset();load()">@for(t of types;track t){<option [value]="t">{{names[t]}}</option>}</select></label>
<form (ngSubmit)="save()"><h3>{{editing?'Editar registro':'Nuevo registro'}}</h3><div class="filters">@for(f of fields;track f[0]){
<label>{{f[1]}}@if(options(f);as opts){<select [(ngModel)]="form[f[0]]" [name]="f[0]"><option value="">Seleccionar</option>@for(o of opts;track o[0]){<option [value]="o[0]">{{o[1]}}</option>}</select>}@else{<input [type]="f[2]||'text'" [(ngModel)]="form[f[0]]" [name]="f[0]">}</label>}</div>
<button [disabled]="busy">Guardar</button> @if(editing){<button type="button" class="secondary" (click)="reset()">Volver</button>}</form><p role="status">{{message}}</p>
<div class="cards">@for(r of rows;track r['id']){<article><h3>{{r['display_name']||r['name']||r['model']||r['note']||names[type]}}</h3>
<p>{{r['email']||r['plate']||r['code']||r['starts_at']||r['status']}}</p><p>{{r['enabled']===false?'Inactivo':''}}</p>
@if(!calendar && type!=='enrollments'){<button class="secondary" (click)="edit(r)">Editar</button> }
<button class="secondary" (click)="retire(r)">{{calendar?'Retirar':'Desactivar'}}</button></article>}</div></section>`})
export class Catalog{
 @Input() instructor=false;
 api=inject(Api);cd=inject(ChangeDetectorRef);type='users';form:Row={};editing='';rows:Row[]=[];refs:Record<string,string[][]>={};message='';busy=false;
 names:Record<string,string>={users:'Personas',courses:'Cursos',enrollments:'Matrículas',vehicles:'Flota',windows:'Jornadas',blocks:'Bloqueos','theory-sessions':'Sesiones teóricas'};
 get types(){return this.instructor?['windows','blocks']:Object.keys(schemas);}
 get calendar(){return ['windows','blocks','theory-sessions'].includes(this.type);}
 get fields(){return schemas[this.type].filter(f=>!this.editing||!['role','password','code'].includes(f[0]));}
 reset(){this.form={};this.editing='';}
 ngOnInit(){if(this.instructor)this.type='windows';this.load();}
 options(f:string[]){return this.refs[f[2]]??(f[2]?.includes('|')?f[2].split('|').map(k=>[k,k]):null);}
 async load(){try{
   if(!this.instructor){const [u,c,v]=await Promise.all(['users','courses','vehicles'].map(t=>this.api.call<{items:Row[]}>(t+'?size=100')));
     this.refs={students:u.items.filter(r=>r['role']==='STUDENT').map(r=>[r['id'],r['display_name']]),teachers:u.items.filter(r=>r['role']==='INSTRUCTOR').map(r=>[r['id'],r['display_name']]),courses:c.items.map(r=>[r['id'],r['name']]),vehicles:v.items.map(r=>[r['id'],r['model']])};
   }else this.refs={teachers:[[this.api.session()!.id,this.api.session()!.displayName]],vehicles:[]};
   const data=await this.api.call<Row[]|{items:Row[]}>(this.type);this.rows=Array.isArray(data)?data:data.items;
 }catch(e){this.message=(e as Error).message;}finally{this.cd.markForCheck();}}
 edit(r:Row){this.editing=r['id'];this.form={};for(const [key] of this.fields){const sql=key.replace(/[A-Z]/g,c=>'_'+c.toLowerCase());this.form[key]=r[sql];}}
 async save(){if(this.busy)return;this.busy=true;try{
   const data={...this.form};for(const [k,,t] of this.fields){if(data[k]===''||data[k]==null){delete data[k];continue;}if(t==='datetime-local')data[k]+=':00-05:00';}
   if(this.instructor)data['instructorId']=this.api.session()!.id;
   await this.api.call(this.type+(this.editing?'/'+this.editing:''),this.editing?'PATCH':'POST',data);this.reset();this.message='Guardado.';await this.load();
 }catch(e){this.message=(e as Error).message;}finally{this.busy=false;this.cd.markForCheck();}}
 async retire(r:Row){try{await this.api.call(this.type+'/'+r['id'],this.calendar?'DELETE':'PATCH',this.calendar?undefined:this.type==='enrollments'?{status:'WITHDRAWN'}:{enabled:false});await this.load();this.message='Registro actualizado.';}catch(e){this.message=(e as Error).message;}this.cd.markForCheck();}
}
