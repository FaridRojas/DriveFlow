import { Injectable, signal } from '@angular/core';
export interface Session { accessToken:string; role:string; displayName:string; id:string }
@Injectable({providedIn:'root'})
export class Api {
  readonly session=signal<Session|null>(null);
  private renewal?:Promise<boolean>;
  private async auth(path:string,body:unknown){
    const csrf=await fetch('/api/v1/auth/csrf',{cache:'no-store'});
    const {token}=await csrf.json();
    return fetch('/api/v1/auth/'+path,{method:'POST',headers:{'X-XSRF-TOKEN':token,'Content-Type':'application/json'},body:JSON.stringify(body)});
  }
  async login(email:string,password:string){
    const response=await this.auth('login',{email,password});
    if(!response.ok)throw Error(response.status===429?'Espera un minuto.':'Revisa el correo y la contraseña.');
    this.session.set(await response.json());
  }
  renew(){return this.renewal??=this.auth('refresh',{}).then(async r=>{this.session.set(r.ok?await r.json():null);return r.ok;}).finally(()=>this.renewal=undefined);}
  async logout(){const r=await this.auth('logout',{});if(!r.ok)throw Error('No se pudo cerrar la sesión.');this.session.set(null);}
  async call<T>(path:string,method='GET',body?:unknown,headers:Record<string,string>={}):Promise<T>{
    const request=()=>fetch('/api/v1/'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+this.session()?.accessToken,...headers},body:body===undefined?undefined:JSON.stringify(body)});
    let response=await request();
    if(response.status===401&&await this.renew())response=await request();
    if(!response.ok){const p=await response.json().catch(()=>({}));throw Error(p.detail??('Solicitud rechazada ('+response.status+').'));}
    return response.status===204?undefined as T:response.json();
  }
}
export const home=(role:string)=>role==='ADMIN'?'/admin/agenda':role==='INSTRUCTOR'?'/instructor/agenda':'/alumno/inicio';

