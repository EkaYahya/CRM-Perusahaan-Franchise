import Image from "next/image";

export function BrandMark({name,color,logoUrl}:{name:string;color:string;logoUrl?:string}){
  return <span className={`brand-chip ${logoUrl?"has-logo":""}`} style={{"--chip":color} as React.CSSProperties}>{logoUrl&&<Image className="brand-mark-image" src={logoUrl} alt={`Logo ${name}`} width={20} height={20} unoptimized/>}<span>{name}</span></span>;
}
