// 舞台：米友仁《云山图》（1130，克利夫兰艺术博物馆，CC0）作底的横卷、会吃墨的宣纸 + 78 张有厚度的牌。坐标单位是 CSS 像素，原点在画布中心。
const pic = (n) =>
  new Promise((ok, no) => {
    const go = () => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = INK[n];
    };
    if (window.INK?.[n]) return go();
    const s = document.createElement('script');
    s.src = `ink/${n}.js`;
    s.onload = go;
    s.onerror = no;
    document.head.append(s);
  });
function makeStage(cv, calm) {
  if (!window.THREE) return null;
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const T = THREE,
    V2 = T.Vector2,
    V3 = T.Vector3,
    ren = new T.WebGLRenderer({ canvas: cv, context: gl, antialias: true });
  ren.autoClear = false;
  let W = 1,
    H = 1,
    D = 1,
    dpr = Math.min(devicePixelRatio || 1, 2);
  const cam = new T.PerspectiveCamera(35, 1, 10, 9000),
    sc = new T.Scene(),
    sh2 = new T.Scene(),
    ds = new T.Scene(),
    ts = new T.Scene(),
    tops = new T.Scene(),
    flat = new T.Scene(),
    ocam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  flat.add(quad);
  const tx = (img, mip) => {
    const t = new T.Texture(img);
    if (!mip) t.format = T.LuminanceFormat;
    t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter;
    t.generateMipmaps = !!mip;
    t.anisotropy = mip ? Math.min(8, ren.capabilities.getMaxAnisotropy()) : 1;
    t.needsUpdate = true;
    return t;
  };
  const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const NO =
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}';
  const mk = (u, f) =>
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: VS,
      fragmentShader: 'varying vec2 v;' + f,
      depthTest: false,
      depthWrite: false,
    });
  const U = (v) => ({ value: v }),
    asp = U(1),
    dtU = U(0.016);
  // —— 宣纸吃墨：r 湿墨，g 已干的墨，b 水分。墨只洇开、变干、变淡，不流动
  let fld,
    pap,
    wet = !calm;
  const LIVE = 0.24;
  const rt = (w, h) =>
    new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      format: T.RGBAFormat,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      depthBuffer: false,
      generateMipmaps: false,
    });
  const px = U(new V2()),
    papT = U(null);
  const M = {
    pap: mk(
      { asp },
      NO +
        'uniform float asp;void main(){vec2 x=v*vec2(asp,1.)*300.;vec2 z=x+vec2(ns(x*.045),ns(x*.05+20.))*34.;float f=0.;for(int i=0;i<4;i++){float g=float(i)*.83+.3;vec2 k=mat2(cos(g),sin(g),-sin(g),cos(g))*z;float h=ns(vec2(k.x*.07,k.y*.95)+float(i)*17.);f+=h*h*h*1.1;}f=clamp(f*.9,0.,1.);float b=fb(x*.11+3.);gl_FragColor=vec4(f,b,ns(x*2.3)*.55+ns(x*1.1+5.)*.45,1.);}',
    ),
    dry: mk(
      { F: U(null), Q: papT, px, dt: dtU },
      `uniform sampler2D F,Q;uniform vec2 px;uniform float dt;void main(){vec4 c=texture2D(F,v);vec3 q=texture2D(Q,v).rgb;float th=.05+.30*smoothstep(.30,.75,q.g)*(.55+q.r*.9);vec3 a=vec3(0.);float g=0.;
   for(int i=0;i<4;i++){vec2 o=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);vec4 n=texture2D(F,v+o);float w=smoothstep(th,th+.18,max(n.b,c.b));a+=vec3((n.r-c.r)*w,0.,(n.b-c.b)*w);g=max(g,abs(n.b-c.b));}
   float k=min(.23,dt*13.);c.r+=a.x*k;c.b+=a.z*k;c.b*=exp(-dt*.55);float d=min(1.,dt*(.55+1.6*(1.-min(c.b,1.))+9.*g));float m=c.r*d;c.r-=m;c.g+=m;c.g=max(0.,c.g*exp(-dt*${LIVE})-dt*.006);gl_FragColor=vec4(max(c.rgb,0.),1.);}`,
    ),
    bru: new T.ShaderMaterial({
      uniforms: {
        Q: papT,
        asp,
        a: U(new V2()),
        b: U(new V2()),
        r: U(new V2()),
        k: U(1),
        w: U(1),
        y: U(0),
        sd: U(0),
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendEquation: T.MaxEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      vertexShader:
        'uniform vec2 a,b,r;uniform float asp;varying vec2 x;void main(){float m=max(r.x,r.y)*1.9;vec2 lo=min(a,b)-m,hi=max(a,b)+m;x=mix(lo,hi,uv);gl_Position=vec4(x/vec2(asp,1.)*2.-1.,0.,1.);}',
      fragmentShader:
        NO +
        `uniform sampler2D Q;uniform vec2 a,b,r;uniform float asp,k,w,y,sd;varying vec2 x;void main(){vec3 q=texture2D(Q,x/vec2(asp,1.)).rgb;vec2 d=b-a;float L=length(d),m,t=0.,br=1.;
    if(L<.0008){vec2 e=x-b;float l=length(e),g=atan(e.y,e.x);float o=ns(vec2(cos(g),sin(g))*2.1+sd)*.62+ns(vec2(cos(g),sin(g))*6.+sd*1.7)*.3+(q.g-.5)*.5;m=1.-smoothstep(.86,1.02,l/r.x/(.45+o*1.05));br=.62+.6*smoothstep(.25,.8,l/r.x)+(fb(x*30.+sd)-.5)*.7;}
    else{t=clamp(dot(x-a,d)/(L*L),0.,1.);vec2 e=x-a-d*t;float R=mix(r.x,r.y,t),u=(d.x*e.y-d.y*e.x)/L/R;float l=length(e)/R+(q.g-.5)*.30+(q.r-.4)*.12;m=1.-smoothstep(.82,1.,l);float h=ns(vec2(u*7.+sd,3.))*.6+ns(vec2(u*19.+sd,8.))*.4;float tooth=h*.72+q.b*.4;m*=smoothstep(y-.13,y+.13,tooth);br=.66+.5*h;}
    if(m<.01)discard;gl_FragColor=vec4(k*m*br,0.,w*m*(1.-y*.8),1.);}`,
    }),
  };
  const pass = (m, to) => {
    quad.material = m;
    ren.setRenderTarget(to);
    ren.render(flat, ocam);
  };
  const q = []; // 待落的笔。坐标、半径都是 CSS 像素；没有 px/py 就是一滴
  const ink = (x, y, o = {}) => {
    if (!wet || q.length > 90) return;
    const rr = o.r ?? 16;
    q.push({
      x,
      y,
      px: o.px ?? x,
      py: o.py ?? y,
      r: rr,
      r0: o.r0 ?? rr,
      k: o.k ?? 0.5,
      w: o.w ?? 0.7,
      dry: o.dry ?? 0,
      sd: o.sd ?? Math.random() * 50,
      t: o.at ? tt + o.at : 0,
    });
  };
  const splash = (x, y, R, k = 0.8) => {
    ink(x, y, { r: R, k: k * 0.55, w: 1.1 });
    ink(x + R * 0.25, y - R * 0.18, { r: R * 0.62, k, w: 0.9, at: 0.09 });
    const a0 = Math.random() * 6.28;
    for (let i = 0; i < 9; i++) {
      const a = a0 + i * 0.7 + Math.random() * 0.5,
        d = R * (0.85 + Math.random() ** 1.6 * 1.15),
        l = i % 5 ? 0 : R * (0.06 + Math.random() * 0.1),
        X = x + Math.cos(a) * d,
        Y = y + Math.sin(a) * d,
        z = R * (0.012 + Math.random() ** 2.4 * 0.085);
      ink(X + Math.cos(a) * l, Y + Math.sin(a) * l, {
        px: l ? X : undefined,
        py: l ? Y : undefined,
        r: z,
        r0: z * 0.75,
        k: k * (0.7 + Math.random() * 0.5),
        w: 0.45,
        at: 0.05 + Math.random() * 0.12,
      });
    }
  };
  function sim(dt) {
    if (!wet) return;
    dtU.value = dt;
    M.dry.uniforms.F.value = fld.a.texture;
    pass(M.dry, fld.b);
    [fld.a, fld.b] = [fld.b, fld.a];
    const u = M.bru.uniforms;
    let n = 0;
    for (let i = 0; i < q.length && n < 28; i++) {
      const s = q[i];
      if (s.t > tt) continue;
      q.splice(i--, 1);
      n++;
      u.a.value.set(s.px / H, 1 - s.py / H);
      u.b.value.set(s.x / H, 1 - s.y / H);
      u.r.value.set(s.r0 / H, s.r / H);
      u.k.value = s.k;
      u.w.value = s.w;
      u.y.value = s.dry;
      u.sd.value = s.sd;
      pass(M.bru, fld.a);
    }
  }
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  // —— 横卷：原画只取墨色。云气在山间走，手到处云气让开；卷子随步骤向左展开
  const PA = 4.4321,
    bg = mk(
      {
        B: U(blank),
        F: U(blank),
        Q: papT,
        asp,
        sc: U(1),
        of: U(0),
        c: U(0.8),
        t: U(0),
        veil: U(0),
        prot: U(0),
        on: U(0),
        m: U(new V2()),
        mp: U(new V2(0.5, 0.5)),
        ms: U(0),
        lb: U(new T.Vector4(0.5, 0.5, 0.1, 0)),
        ni: U(0),
        nc: U(new V2(0.5, 0.5)),
        rg: U(new T.Vector4(0.5, 0.5, 0, 0)),
      },
      NO +
        `uniform sampler2D B,F,Q;uniform float asp,sc,of,c,t,veil,prot,on,ms;uniform vec2 m,mp;uniform vec4 lb,rg;uniform float ni;uniform vec2 nc;
 float I(vec2 p){float e=smoothstep(0.,.02,p.y)*smoothstep(1.,.985,p.y)*smoothstep(-.02,.01,p.x)*smoothstep(1.02,.99,p.x);p=clamp(p,.003,.997);float k=step(.5,p.x),a=texture2D(B,vec2((p.x-k*.49)/.51,1.-(k+p.y)*.5)).r;return a*a*e;}
 void main(){vec2 a=vec2(asp,1.),u=(v-nc)*(1.-.085*ni*ni*(3.-2.*ni))+nc,p=vec2(c+(u.x-.5)*asp/(sc*${PA}),((1.-u.y)-of)/sc);vec3 q=texture2D(Q,v).rgb;p-=vec2(m.x*mix(.0012,.0085,clamp(p.y,0.,1.)),-m.y*.006*p.y);
 vec2 z=vec2(p.x*${PA},p.y);float d=I(p),f1=fb(vec2(z.x*1.9-t*.020,z.y*6.5+t*.006)),f2=fb(vec2(z.x*3.1+t*.013+5.,z.y*9.-t*.004));
 float ms1=smoothstep(.44,.74,f1)*.80+smoothstep(.52,.78,f2)*.40;ms1*=smoothstep(.20,.36,p.y)*smoothstep(.98,.60,p.y);vec2 o=(v-mp)*a;ms1*=1.-ms*.92*exp(-dot(o,o)*16.);d*=1.-clamp(ms1,0.,.93);
 float w=clamp(on*1.75-(1.-v.x)*.9-fb(v*a*5.)*.5,0.,1.);d*=smoothstep(0.,.35,w);float d0=d,rr=(length((v-rg.xy)*a)-rg.z+(fb(v*a*7.)-.5)*.10)/(.05+rg.z*.16),wv=rg.w*exp(-rr*rr);
 vec2 e=(v-vec2(.5,.56))*vec2(1.15,1.25);float ve=clamp(veil*exp(-dot(e,e)*4.5)+veil*.22,0.,.95);
 vec4 f=texture2D(F,v);float i=(f.r*.85+f.g)*(1.-min(prot*1.12*exp(-dot(e,e)*1.3),.97))*(.80+.44*q.b)*(.86+.28*q.r);
 vec2 l=(v-lb.xy)/vec2(lb.z,.075);d*=(1.-ve)*(.92+.16*q.b)*(1.-lb.w*.82*exp(-dot(l,l)*dot(l,l)*.7));d*=1.+wv*1.1;d=max(d,i)+.4*min(d,i);
 vec3 pp=vec3(.968,.962,.942)*(1.-.022*q.r-.022*q.b-.018*(q.g-.4));vec3 k=pp*exp(-3.05*d*vec3(1.,.985,.95));
 k=mix(k,vec3(.969,.969,.957),smoothstep(.30,.03,v.y)*smoothstep(.70,.80,veil)); // 入夜：墨从牌下洇满整张纸，山水反白，像一张拓片
 if(ni>.001){vec2 o2=(v-nc)*a;float r=length(o2),n=fb(v*a*4.5+2.)*.42+fb(v*a*17.)*.13+q.b*.12,N=ni*(length(a)+.85)-r-n,on2=smoothstep(0.,.13,N);
  float mt=1.-exp(-2.3*d0),vg=.34+.66*smoothstep(.05,.75,r)*smoothstep(1.35,.55,r);vec3 kn=vec3(.040,.041,.045)+vec3(.012)*q.b+vec3(.70,.69,.66)*mt*(.38+.26*q.b)*vg*(1.+wv*2.2)+vec3(.75,.74,.70)*wv*(.06+.05*q.b)+vec3(.20,.195,.18)*exp(-r*r*5.5)*ni*(.8+.4*q.b);
  k*=1.-.55*smoothstep(-.16,0.,N);k=mix(k,kn,on2);}
 gl_FragColor=vec4(k,1.);}`,
    );
  const pan = { c: 0.8, v: 0, t: 0.8, o: 0, half: () => W / H / (bg.uniforms.sc.value * PA) / 2 };
  // —— 牌的形体：圆角、有厚度、可弯
  const TH = 0.016,
    geo = (() => {
      const r = 0.05,
        hw = 0.5,
        hh = 0.8333,
        ax = (h, n) => {
          const e = [0, 0.4, 0.75, 1].map((k) => -h + r * k),
            o = [...e];
          for (let i = 1; i < n; i++) o.push(-h + r + ((2 * h - 2 * r) * i) / n);
          return [...o, ...e.map((k) => -k).reverse()];
        };
      const X = ax(hw, 8),
        Y = ax(hh, 12),
        p = [],
        n = [],
        ix = [],
        nx = X.length,
        ny = Y.length,
        rd = (x, y) => {
          const a = Math.abs(x) - hw + r,
            b = Math.abs(y) - hh + r;
          if (a > 0 && b > 0) {
            const k = Math.max(a, b) / Math.hypot(a, b);
            return [Math.sign(x) * (hw - r + a * k), Math.sign(y) * (hh - r + b * k)];
          }
          return [x, y];
        };
      for (const s of [1, -1]) {
        const o = p.length / 3;
        for (const y of Y)
          for (const x of X) {
            const c = rd(x, y);
            p.push(c[0], c[1], (s * TH) / 2);
            n.push(0, 0, s);
          }
        for (let j = 0; j < ny - 1; j++)
          for (let i = 0; i < nx - 1; i++) {
            const a = o + j * nx + i,
              b = a + 1,
              c = a + nx,
              d = c + 1;
            s > 0 ? ix.push(a, b, d, a, d, c) : ix.push(a, d, b, a, c, d);
          }
      }
      const lp = [];
      for (let i = 0; i < nx; i++) lp.push([X[i], Y[0]]);
      for (let j = 1; j < ny; j++) lp.push([X[nx - 1], Y[j]]);
      for (let i = nx - 2; i >= 0; i--) lp.push([X[i], Y[ny - 1]]);
      for (let j = ny - 2; j >= 0; j--) lp.push([X[0], Y[j]]);
      const o = p.length / 3,
        L = lp.length - 1;
      lp.forEach(([x, y], i) => {
        const c = rd(x, y),
          A = rd(...lp[(i - 1 + L) % L]),
          B = rd(...lp[(i + 1) % L]),
          l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        for (const z of [1, -1]) {
          p.push(c[0], c[1], (z * TH) / 2);
          n.push((B[1] - A[1]) / l, -(B[0] - A[0]) / l, 0);
        }
      });
      for (let i = 0; i < L; i++) {
        const a = o + i * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      g.setIndex(ix);
      return g;
    })();
  const light = U(new V3(0, 300, 900)),
    back = U(blank);
  const CV =
    'uniform vec2 bend;varying vec3 p,n,w,e;varying float sd;void main(){vec3 o=position;o.z+=bend.x*o.x*o.x*2.+bend.y*o.y*o.y*.8;vec3 m=normal;m.xy-=vec2(4.*bend.x*o.x,1.6*bend.y*o.y)*sign(m.z)*abs(m.z);p=position;sd=normal.z;n=normalMatrix*normalize(m);vec4 q=modelViewMatrix*vec4(o,1.);w=q.xyz;e=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-o;gl_Position=projectionMatrix*q;}';
  const CF =
    NO +
    `uniform sampler2D face,back;uniform vec3 light;uniform float rev,open,glow,lum,al;varying vec3 p,n,w,e;varying float sd;
 float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
 void main(){vec3 N=normalize(n),L=normalize(light-w),E=normalize(-w),Hf=normalize(L+E);vec2 u=p.xy/vec2(1.,1.6667)+.5;float nl=max(dot(N,L),0.),nh=max(dot(N,Hf),0.),s1=pow(nh,90.),s2=pow(nh,14.);vec3 c;
 vec2 b=abs(p.xy)-vec2(.5,.8333)+.05;float ed=-(length(max(b,0.))+min(max(b.x,b.y),0.)-.05);
 if(sd>.5){vec3 E2=normalize(e);vec2 k=E2.xy/max(E2.z,.35);if(rev>.5){u=1.-u;k=-k;}
  float d=1.-lu(textureLod(face,u,3.6).rgb);vec2 t=clamp(u-k*vec2(1.,.6)*(d-.12)*.05,.004,.996);vec3 a=texture2D(face,t).rgb;float dk=1.-lu(a),rd=clamp((a.r-a.g)*2.,0.,1.);vec3 pp=vec3(.965,.961,.945)*(1.-.035*fb(u*vec2(160.,266.)));
  float r=length((u-.5)*vec2(1.,1.667)),m=open*1.62-r-fb(u*vec2(5.,8.3)+3.)*.42-fb(u*vec2(24.,40.))*.1;float o=smoothstep(0.,.2,m);float wt=exp(-pow((m-.04)/.07,2.))*step(.001,open)*(1.-smoothstep(.8,1.,open));
  c=mix(pp,a,o)*(1.-.62*wt);c*=.80+.23*nl;c+=s1*(.03+.19*dk*o+.2*rd)+s2*(.015+.03*dk*o);c=mix(c,vec3(.5),.35*smoothstep(.012,.004,ed));}
 else if(sd<-.5){u.x=1.-u.x;vec3 E2=normalize(e);vec2 k=E2.xy/max(-E2.z,.35);k.x=-k.x;vec3 a=texture2D(back,clamp(u-k*.018,.004,.996)).rgb;float f=smoothstep(.22,.6,lu(a));
  c=a*(.55+.6*nl)+s2*.10+s1*.18+f*s2*.55;c+=smoothstep(.016,.004,ed)*(.05+.08*nl+glow*.5);c+=glow*f*.22;}
 else{c=vec3(.86,.855,.84)*(.6+.45*nl)*(.8+.4*smoothstep(-.012,.008,p.z))+s2*.15;}
 gl_FragColor=vec4(c*lum,al);}`;
  const sg = new T.PlaneGeometry(1.7, 2.4),
    SM = () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { a: U(0), s: U(0.1) },
        vertexShader:
          'varying vec2 x;void main(){x=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 x;uniform float a,s;void main(){vec2 b=abs(x)-vec2(.5,.8333)+s;float d=length(max(b,0.))+min(max(b.x,b.y),0.)-s;float k=1.-smoothstep(-s*1.3,s*2.2,d);gl_FragColor=vec4(.05,.05,.06,a*k*k);}',
      });
  const PK = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sp', 's'],
    mkP = () => ({ x: 0, y: 600, z: 0, rx: 0, ry: Math.PI, rz: 0, sp: 0, s: 100 });
  const cards = [...Array(78)].map((_, i) => {
    const u = {
      face: U(blank),
      back,
      light,
      rev: U(0),
      open: U(0),
      glow: U(0),
      lum: U(1),
      al: U(1),
      bend: U(new V2()),
    };
    const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: u, vertexShader: CV, fragmentShader: CF }));
    m.frustumCulled = false;
    const sh = new T.Mesh(sg, SM());
    sh.renderOrder = -1;
    sh.visible = false;
    sh2.add(sh);
    sc.add(m);
    return {
      i,
      m,
      sh,
      u,
      p: mkP(),
      v: Object.fromEntries(PK.map((k) => [k, 0])),
      t: mkP(),
      k: 120,
      c: 19,
      shade: 0,
      open: 0,
      glow: 0,
      lum: 1,
      id: -1,
    };
  });
  const dim = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { a: U(0), asp },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        NO +
        'varying vec2 v;uniform float a,asp;void main(){float n=fb(v*vec2(asp,1.)*4.);gl_FragColor=vec4(.969,.969,.957,smoothstep(0.,.45,a*1.5-n*.5)*.95);}',
    }),
  );
  ds.add(dim);
  // 弹雪：翻过侧面那一刻，白点从牌缝里弹出来，慢慢停住、化掉
  const NP = 150,
    pp = new Float32Array(NP * 3),
    pa = new Float32Array(NP),
    ps = new Float32Array(NP),
    pv = [],
    pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  pg.setAttribute('a', new T.BufferAttribute(pa, 1));
  pg.setAttribute('s', new T.BufferAttribute(ps, 1));
  const pts = new T.Points(
    pg,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'attribute float a,s;varying float o;void main(){o=a;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=s;gl_Position=projectionMatrix*q;}',
      fragmentShader:
        'varying float o;void main(){float l=length(gl_PointCoord-.5);gl_FragColor=vec4(.96,.955,.93,o*smoothstep(.5,.28,l));}',
    }),
  );
  pts.frustumCulled = false;
  pts.visible = false;
  pts.renderOrder = 3;
  tops.add(pts);
  let pt = 9;
  const burst = () => {
    if (calm) return;
    const c = cards.reduce((m, c) => ((c.f || 0) > (m.f || 0) ? c : m), cards[0]).p;
    pt = 0;
    for (let i = 0; i < NP; i++) {
      const s = Math.random() < 0.5 ? -1 : 1,
        f = Math.random() ** 1.7,
        y = (Math.random() - 0.5) * 1.7;
      pp[i * 3] = c.x;
      pp[i * 3 + 1] = c.y + y * c.s;
      pp[i * 3 + 2] = c.z + 20;
      pv[i] = [
        s * (0.25 + f * 4.2) * c.s,
        (y * 0.9 + (Math.random() - 0.5) * 1.3) * c.s * (0.4 + f),
        (Math.random() - 0.3) * c.s * 1.6,
      ];
      ps[i] = (1.6 + Math.random() ** 5 * 10) * dpr;
      pa[i] = 0.35 + Math.random() * 0.65;
    }
    pg.attributes.s.needsUpdate = true;
    pg.attributes.a.needsUpdate = true;
    pts.visible = true;
  };
  const snow = (dt) => {
    if (!pts.visible) return;
    pt += dt;
    const k = Math.exp(-dt * 2.3);
    for (let i = 0; i < NP; i++) {
      const v = pv[i];
      for (let j = 0; j < 3; j++) {
        v[j] *= k;
        pp[i * 3 + j] += v[j] * dt;
      }
      pp[i * 3 + 1] -= dt * 9;
      if (pt > 0.9) pa[i] *= Math.exp(-dt * (1.2 + (i % 7) * 0.25));
    }
    pg.attributes.position.needsUpdate = true;
    pg.attributes.a.needsUpdate = true;
    if (pt > 5) pts.visible = false;
  };
  const ring = (x, y, k) => {
    if (calm) return;
    const r = bg.uniforms.rg.value;
    r.set(x / W, 1 - y / H, 0.02, k);
    rk = k;
  };
  let rk = 0;
  const qz = new T.Quaternion(),
    qt = new T.Quaternion(),
    AX = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];
  const st = {
    cards,
    veil: 0,
    prot: 0,
    dim: 0,
    act: 0,
    night: 0,
    nc: null,
    ring,
    burst,
    pan,
    ptr: { x: 0, y: 0 },
    ink,
    splash,
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    get D() {
      return D;
    },
    tick: null,
    fps: 0,
  };
  const setFace = (c, id, rev) => {
    c.u.rev.value = rev;
    if (c.id === id) return;
    c.id = id;
    return pic(id).then((im) => {
      if (c.id === id) {
        const o = c.u.face.value;
        c.u.face.value = tx(im, true);
        if (o !== blank) o.dispose();
      }
    });
  };
  st.setFace = setFace;
  let bk = '';
  const setBg = () => {
    const k = W >= 900 ? 'mi-l' : 'mi-p';
    if (k === bk) return;
    bk = k;
    pic(k).then((im) => {
      if (bk !== k) return;
      const o = bg.uniforms.B.value;
      bg.uniforms.B.value = tx(im);
      if (o !== blank) o.dispose();
    });
  };
  pic('back').then((im) => (back.value = tx(im, true)));
  st.size = () => {
    const w = cv.clientWidth,
      h = cv.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    const first = W === 1;
    W = w;
    H = h;
    D = H / 2 / Math.tan((35 * Math.PI) / 360);
    cam.aspect = W / H;
    cam.position.z = D;
    cam.far = D + 3000;
    cam.updateProjectionMatrix();
    ren.setPixelRatio(dpr);
    ren.setSize(W, H, false);
    asp.value = W / H;
    dim.scale.set(W * 1.3, H * 1.3, 1);
    setBg();
    {
      const p = W / H < 1.1;
      bg.uniforms.sc.value = p ? 0.66 : 0.94;
      bg.uniforms.of.value = p ? 0.3 : 0.13;
    }
    if (wet) {
      fld && (fld.a.dispose(), fld.b.dispose());
      pap?.dispose();
      const n = Math.min(W < 700 ? 520 : 680, Math.min(W, H)),
        [w, h] = W > H ? [Math.round((n * W) / H), n] : [n, Math.round((n * H) / W)];
      fld = { a: rt(w, h), b: rt(w, h) };
      px.value.set(1 / w, 1 / h);
      if (first) {
        ren.setRenderTarget(fld.a);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) wet = false;
        ren.setRenderTarget(null);
      }
    }
    pap = new T.WebGLRenderTarget(
      ...(W > H ? [Math.round((900 * W) / H), 900] : [800, Math.round((800 * H) / W)]),
      { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false },
    );
    pass(M.pap, pap);
    papT.value = pap.texture;
    ren.setRenderTarget(null);
  };
  let low = 0,
    last = 0,
    acc = 0,
    cnt = 0,
    tt = 0,
    seen = true;
  new IntersectionObserver((e) => (seen = e[0].isIntersecting)).observe(cv);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) {
      last = now;
      return;
    }
    const raw = (now - last) / 1000,
      dt = Math.min(0.05, Math.max(0.001, raw));
    last = now;
    tt += dt;
    if (raw < 0.3) {
      acc += raw;
      if (++cnt === 50) {
        st.fps = 50 / acc;
        if (st.fps < 42 && dpr > 1) {
          dpr = Math.max(1, dpr * 0.78);
          ren.setPixelRatio(dpr);
          ren.setSize(W, H, false);
        } else if (st.fps < 22 && ++low > 2 && !window.__test) {
          wet = false;
          bg.uniforms.F.value = blank;
        }
        acc = cnt = 0;
      }
    }
    st.tick?.(tt, dt);
    const n = Math.ceil(dt / 0.0085),
      h = dt / n;
    let hi = 0;
    for (const c of cards) {
      const p = c.p,
        v = c.v,
        t = c.t;
      for (const k of ['rz', 'sp']) p[k] += Math.round((t[k] - p[k]) / 6.283185307) * 6.283185307;
      if (calm || c.snap) {
        for (const k of PK) {
          p[k] = t[k];
          v[k] = 0;
        }
        c.snap = false;
      } else
        for (let i = 0; i < n; i++)
          for (const k of PK) {
            v[k] += ((t[k] - p[k]) * c.k - v[k] * c.c) * h;
            p[k] += v[k] * h;
          }
      const u = c.u,
        b = u.bend.value;
      b.set(
        Math.max(-0.1, Math.min(0.1, v.ry * 0.012 - v.x * 0.00003)),
        Math.max(-0.12, Math.min(0.12, v.rx * 0.02 + v.y * 0.00005)),
      );
      if (c.open > 0 && c.open < 1) c.open = calm ? 1 : Math.min(1, c.open + dt / 2.1);
      u.open.value = c.open < 1 ? 1 - Math.pow(1 - c.open, 1.7) : 1;
      u.lum.value += ((c.lum ?? 1) - u.lum.value) * Math.min(1, dt * 9);
      u.glow.value += (c.glow - u.glow.value) * Math.min(1, dt * 10);
      const m = c.m;
      {
        // 正在归位的牌留在最上层，等白幕散了再落下；这时又点开另一张，它就地淡出，沉到白幕后面
        const was = c.onTop,
          gone = !!was && !c.top && st.dim > 0;
        c.fd = calm ? 1 : (c.fd ?? 1) + ((gone ? 0 : 1) - (c.fd ?? 1)) * Math.min(1, dt * 11);
        c.gone = gone;
        c.onTop = !!c.top || (gone ? c.fd > 0.05 && !calm : !!was && (p.z > 45 || dim.visible));
        if (c.onTop !== !!was) (c.onTop ? tops : sc).add(m);
        if (c.onTop) hi = Math.max(hi, p.z);
      }
      {
        const o = (c.al ?? 1) * c.fd;
        u.al.value = o;
        m.material.transparent = o < 0.995;
      }
      m.visible =
        (c.al ?? 1) * c.fd > 0.01 &&
        Math.abs(p.y) < H * 0.5 + p.s * 1.7 &&
        Math.abs(p.x) < W * 0.5 + p.s * 1.7;
      m.position.set(p.x, p.y, p.z);
      m.scale.setScalar(p.s);
      m.quaternion.setFromAxisAngle(AX[2], p.rz);
      m.quaternion
        .multiply(qz.setFromAxisAngle(AX[0], p.rx))
        .multiply(qt.setFromAxisAngle(AX[1], p.ry))
        .multiply(qz.setFromAxisAngle(AX[2], p.sp));
      const s = c.sh,
        a = s.material.uniforms.a;
      a.value += ((c.gone ? 0 : c.shade) - a.value) * Math.min(1, dt * (c.gone ? 14 : 6));
      s.visible = a.value > 0.01 && m.visible;
      if (s.visible) {
        const f = Math.max(0, p.z) + 18,
          z = Math.max(-6, Math.min(172, p.z - 150)),
          to = c.onTop && (c.top || st.dim > 0) ? ts : !c.onTop && p.z > 200 ? sc : sh2;
        if (s.parent !== to) to.add(s);
        s.position.set(p.x - st.ptr.x * 0.012 * (1 + f / 40), p.y - f * 0.34 - 6, z);
        s.rotation.z = p.rz;
        s.scale.set(p.s * Math.max(0.14, Math.abs(Math.cos(p.ry))), p.s * Math.abs(Math.cos(p.rx)), 1);
        s.material.uniforms.s.value = Math.min(0.3, 0.06 + f / 900);
      }
    }
    light.value.x += (st.ptr.x * 0.9 - light.value.x) * Math.min(1, dt * 5);
    light.value.y += (-st.ptr.y * 0.9 + H * 0.18 - light.value.y) * Math.min(1, dt * 5);
    light.value.z = -D + H * 0.62 + hi * 0.62;
    const B = bg.uniforms;
    B.veil.value += (st.veil - B.veil.value) * Math.min(1, dt * 2.2);
    if (B.B.value !== blank) B.on.value = calm ? 1 : Math.min(1, B.on.value + dt * 0.36);
    B.t.value = calm ? 0 : tt;
    B.prot.value += (st.prot - B.prot.value) * Math.min(1, dt * 2);
    B.m.value.set(light.value.x / W, light.value.y / H);
    {
      const h = Math.min(0.5, pan.half()),
        g = Math.max(h, Math.min(1 - h, pan.t + pan.o + (calm ? 0 : Math.sin(tt * 0.045) * 0.006)));
      if (calm) pan.c = g;
      else {
        const x = pan.drag ? 30 : 1.5,
          d = pan.drag ? 11 : 2.6;
        pan.v += ((g - pan.c) * x - pan.v * d) * dt;
        pan.c += pan.v * dt;
      }
      B.c.value = pan.c;
    }
    st.act = Math.max(0, st.act - dt * 0.22);
    {
      const l = st.lab,
        q = B.lb.value;
      if (l) {
        q.x = (l.left + l.width / 2) / W;
        q.y = 1 - (l.top + l.height / 2) / H;
        q.z = (l.width / W) * 0.62 + 0.02;
      }
      q.w += ((l ? 1 : 0) - q.w) * Math.min(1, dt * 4);
    }
    B.ms.value += (Math.min(1, st.act * 1.6) - B.ms.value) * Math.min(1, dt * 2.2);
    {
      const k = Math.min(1, dt * 4),
        q = B.mp.value;
      q.x += (st.ptr.x / W + 0.5 - q.x) * k;
      q.y += (0.5 - st.ptr.y / H - q.y) * k;
    }
    const A = dim.material.uniforms.a;
    A.value += (st.dim - A.value) * Math.min(1, dt * 5);
    dim.visible = A.value > 0.01;
    {
      B.ni.value = st.night;
      if (st.nc) B.nc.value.set(st.nc[0] / W, 1 - st.nc[1] / H);
      const r = B.rg.value;
      if (rk > 0) {
        r.z += dt * (0.35 + r.z * 0.9);
        rk = Math.max(0, rk - dt * 0.55);
        r.w = rk;
      } else r.w = 0;
      snow(dt);
    }
    sim(dt);
    if (wet) B.F.value = fld.a.texture;
    ren.setRenderTarget(null);
    ren.clear();
    pass(bg, null);
    ren.clearDepth();
    ren.render(sh2, cam);
    ren.clearDepth();
    ren.render(sc, cam);
    ren.clearDepth();
    if (dim.visible) {
      ren.render(ds, cam);
      ren.clearDepth();
    }
    ren.render(ts, cam);
    ren.clearDepth();
    ren.render(tops, cam);
  }
  new ResizeObserver(st.size).observe(cv);
  st.size();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
  return st;
}
