"use client";
export function Brand({provider=false}:{provider?:boolean}){
 return <div className="brand brand-bar"><span className="brand-mark"><img className="brand-symbol" src="/brand/mark.svg" width={32} height={32} alt="" aria-hidden="true"/></span><span className="brand-name">Octifex {provider?'Provider':'Virtual HR'}</span></div>;
}
