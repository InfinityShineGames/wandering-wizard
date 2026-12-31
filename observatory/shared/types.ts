export type Data={
  head:string,dirty:boolean,changes:string[],
  days:{at:string,when:string,yards:{name:string,lived:number|null,picks:number|null,strange:number|null,notes:string[]}[]}[],
  laws:{id:number,at:string,law:string,where:string}[],
  tests:{file:string,names:string[]}[]
}
