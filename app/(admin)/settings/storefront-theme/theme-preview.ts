export type Colors = Record<string,string>
export function validColor(value:unknown):value is string {
  return typeof value==="string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)
}
function rgb(c:string){
  if(!validColor(c))return [0,0,0,1]
  return [parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16),c.length===9?parseInt(c.slice(7),16)/255:1]
}
function composite(c:number[],background:number[]){
  return c.slice(0,3).map((v,i)=>v*c[3]+background[i]*(1-c[3]))
}
function luminance(c:number[]){
  const a=c.map(x=>x/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4)
  return a[0]*0.2126+a[1]*0.7152+a[2]*0.0722
}
export function contrastRatio(fg:string,bg:string,canvas:string){
  const background=composite(rgb(bg),composite(rgb(canvas),[255,255,255]))
  const foreground=composite(rgb(fg),background)
  const a=luminance(foreground),b=luminance(background)
  return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)
}
export function themePreview(p:Colors){
  const get=(keys:string[],fallback:string)=>keys.map(k=>p["theme-"+k]).find(validColor)||fallback
  return {
    background:get(["body-bg","page-bg","canvas","canvas-bg","background"],"#F5F8FA"),
    text:get(["body-text","text","ink","text-primary"],"#193247"),
    menu:get(["nav-bg","menu-bg","navigation-bg","secondary","blue"],"#174D78"),
    menuText:get(["navigation-text-ffffff","nav-text","menu-text","navigation-text","on-secondary"],"#FFFFFF"),
    button:get(["button-bg-ef7d20","button-primary-bg","primary-button-bg","primary","button-bg","forest"],"#EF7D20"),
    buttonText:get(["button-text-ffffff","button-primary-text","primary-button-text","on-primary","button-text"],"#FFFFFF"),
    buttonHover:get(["navigation-bg-f37021","button-primary-hover","primary-button-hover","primary-hover","orange"],"#103B2E"),
    card:get(["card-bg","surface","surface-bg"],"#FFFFFF"),
    price:get(["footer-text-40568f","price","price-text","product-price"],"#174E3D"),
    input:get(["form-bg-ffffff","input-bg","form-bg","surface"],"#FFFFFF"),
    border:get(["form-border-c9d9d2","input-border","border","line"],"#E0E8ED"),
    link:get(["link","link-text","secondary"],"#174D78"),
    footer:get(["footer-bg-ffffff","footer-bg","footer"],"#174D78"),
    footerText:get(["footer-text-174d78","footer-text","on-secondary"],"#174D78"),
  }
}
