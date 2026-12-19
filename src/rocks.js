// Baked once per asteroid variant. Orthographic rock mesh, fractured height
// field and two opposing light sources. No runtime texture dependencies.
function rockArt(seed,size=256) {
  const tile = document.createElement('canvas')
  tile.width=tile.height=size
  const c=tile.getContext('2d'), im=c.createImageData(size,size), p=im.data
  let state=(seed*2654435761)|0
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)|0)>>>0)/4294967296
  const verts=[], tris=[], edges=new Map(), G=1.618034
  const push=(x,y,z)=>verts.push([x,y,z])-1
  // Start with an icosahedron and split its edges with random displacement.
  for(let i of [-1,1]) for(let j of [-G,G]){
    push(0,i,j);push(i,j,0);push(j,0,i)
  }
  function near(a,b) {
    const v=verts[a],w=verts[b]
    return (v[0]-w[0])**2+(v[1]-w[1])**2+(v[2]-w[2])**2<4.1
  }
  for(let i=0;i<12;i++)for(let j=0;j<i;j++)if(near(i,j))
    for(let k=0;k<j;k++)if(near(j,k)&&near(i,k))tris.push([i,j,k])
  for(let v of verts) {
    const r=.34+rnd()*.33
    v[0]*=r;v[1]*=r;v[2]*=r
  }
  function mid(i,j,d) {
    const k=Math.min(i,j)*4096+Math.max(i,j)
    if(edges.has(k))return edges.get(k)
    const a=verts[i], b=verts[j], t=.34+.32*rnd()
    const r=1+[.16,.04,.01][d]+(rnd()-.5)*[.4,.21,.12][d]
    const index=push(...a.map((x,m)=>r*(x*t+b[m]*(1-t))))
    edges.set(k,index)
    return index
  }
  for(let d=0;d<3;d++)for(let i=tris.length-1;i>=0;i--){
    const [a,b,c]=tris[i], j=mid(a,b,d),k=mid(b,c,d),l=mid(c,a,d)
    tris[i]=[j,k,l]
    tris.push([a,j,l],[b,k,j],[c,l,k])
  }
  let x0=3,x1=-3,y0=3,y1=-3
  const squash=.66+.38*rnd()
  for(let k=0;k<3;k++) {
    const a=rnd()*6.28,C=Math.cos(a),S=Math.sin(a),j=(k+1)%3
    for(let v of verts){
      const u=v[k],w=v[j]
      v[k]=C*u-S*w; v[j]=S*u+C*w
      if(k==1)v[0]*=squash
      if(k==2) {
        x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0])
        y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1])
      }
    }
  }
  const scale=size*.925/Math.max(x1-x0,y1-y0)
  for(let v of verts){
    v[0]=(v[0]-(x0+x1)/2)*scale+size/2
    v[1]=(v[1]-(y0+y1)/2)*scale+size/2
    v[2]=(v[2]+3)*scale
  }
  const z=new Float32Array(size*size)
  for(let tri of tris) {
    const a=verts[tri[0]],b=verts[tri[1]],c=verts[tri[2]]
    const x1=b[0]-a[0],y1=b[1]-a[1],x2=c[0]-a[0],y2=c[1]-a[1]
    const det=1/(x1*y2-y1*x2)
    const l=Math.ceil(Math.min(a[0],b[0],c[0])),r=Math.max(a[0],b[0],c[0])
    const t=Math.ceil(Math.min(a[1],b[1],c[1])),d=Math.max(a[1],b[1],c[1])
    for(let y=t;y<=d;y++)for(let x=l;x<=r;x++) {
      const u=((x-a[0])*y2-(y-a[1])*x2)*det,v=((y-a[1])*x1-(x-a[0])*y1)*det
      if(u>=0&&v>=0&&u+v<=1){
        const k=y*size+x
        z[k]=Math.max(z[k],a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]))
      }
    }
  }
  // Multiscale relief introduces smaller fractures on the broad facets.
  const N=size+32, relief=new Float32Array(N*N)
  for(let h=16;h>=1;h>>=1) {
    for(let y=0;y<size+h;y+=h)for(let x=0;x<size+h;x+=h) {
      const i=y*N+x,dx=x&h?h:0,dy=y&h?h*N:0
      relief[i]=(relief[i-dx-dy]+relief[i+dx+dy]+relief[i+dx-dy]+relief[i-dx+dy])*.25
        +(rnd()-.5)*(.19*h+.32)
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const i=y*size+x
    if(z[i])z[i]+=relief[y*N+x]
  }
  const shadow=new Float32Array(size*size), step=Math.min(4,Math.ceil(size*.02))
  for(let i=size;i<z.length-size;i++) {
    const h=z[i]
    if(!h)continue
    const k=i-size+1
    shadow[i]=Math.max(h,shadow[k]-.68)
    const dx=(z[i-1]-z[i+1])*.5,dy=(z[i-size]-z[i+size])*.5
    const inv=1/Math.sqrt(1+dx*dx+dy*dy)
    const sunlight=Math.max(0,(dx-dy+.68)*.635*inv)/(1+4*(shadow[i]-h))
    const rim=Math.max(0,(dy-dx-1.2)*.54*inv)
    // Approximate ambient occlusion from the local curvature of the stone.
    const curvature=(h*4-z[i-step]-z[i+step]-z[i-size*step]-z[i+size*step])*.14
    const grain=.82+rnd()*.28
    const sky=grain*(.54+Math.max(-.35,Math.min(.48,curvature))-.36*dy*inv)
    const l=sunlight*sunlight*grain,b=rim*rim*grain
    p[4*i]=11+15*sky+158*l+41*b
    p[4*i+1]=11+16*sky+164*l+89*b
    p[4*i+2]=27+26*sky+175*l+165*b
    p[4*i+3]=255
  }
  c.putImageData(im,0,0)
  return tile
}
