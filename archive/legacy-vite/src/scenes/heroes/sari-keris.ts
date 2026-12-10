import * as THREE from 'three';
import type {RunState} from '../../game/runtime.js';
import {GROUND_DEPTH} from '../SpellRibbons';

type Keris = NonNullable<RunState['keris']>;

function plate(shape:THREE.Shape,color:number,depth:number){
  const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape,12),new THREE.MeshBasicMaterial({color}));
  mesh.position.z=depth;
  return mesh;
}

export class SariKerisMesh extends THREE.Group {
  private screenUp=new THREE.Vector3();
  private towardCamera=new THREE.Vector3();
  private wake:THREE.Mesh<THREE.ShapeGeometry,THREE.MeshBasicMaterial>;

  constructor(){
    super();
    this.name='sari-keris-companion';

    // Three waves narrow from the broad blade heel into a single point.
    const blade=new THREE.Shape();
    blade.moveTo(-10,-9);
    blade.bezierCurveTo(-13,-4,-7,-1,-5,2);
    blade.bezierCurveTo(-2,6,-12,8,-9,13);
    blade.bezierCurveTo(-7,17,2,16,0,22);
    blade.bezierCurveTo(-2,27,-7,29,-3,35);
    blade.bezierCurveTo(-1,30,7,28,7,23);
    blade.bezierCurveTo(9,17,1,14,0,11);
    blade.bezierCurveTo(-1,8,8,7,7,2);
    blade.bezierCurveTo(6,-2,4,-4,11,-9);
    blade.closePath();
    const steel=plate(blade,0x292a40,0);
    const edge=plate(blade,0xb6c8d4,.15);
    edge.scale.set(.79,.92,1);

    const ridge=new THREE.Shape();
    ridge.moveTo(-3,-8);
    ridge.bezierCurveTo(-7,-4,4,1,0,5);
    ridge.bezierCurveTo(-10,12,-1,14,2,17);
    ridge.bezierCurveTo(7,23,-5,28,-3,33);
    ridge.bezierCurveTo(-1,28,10,23,4,17);
    ridge.bezierCurveTo(0,13,-5,12,3,6);
    ridge.bezierCurveTo(7,1,-2,-5,2,-8);
    ridge.closePath();

    const hilt=new THREE.Shape();
    hilt.moveTo(-12,-10);
    hilt.quadraticCurveTo(-1,-7,12,-10);
    hilt.lineTo(9,-14);
    hilt.lineTo(3,-13);
    hilt.quadraticCurveTo(3,-21,8,-26);
    hilt.quadraticCurveTo(5,-32,-5,-28);
    hilt.quadraticCurveTo(-10,-25,-5,-21);
    hilt.quadraticCurveTo(-1,-19,-3,-14);
    hilt.lineTo(-10,-15);
    hilt.closePath();
    const grip=new THREE.Shape();
    grip.moveTo(-1,-15);
    grip.quadraticCurveTo(0,-22,-5,-24);
    grip.quadraticCurveTo(-5,-28,4,-27);
    grip.quadraticCurveTo(0,-23,1,-15);
    grip.closePath();

    const wake=new THREE.Shape();
    wake.moveTo(-6,0);
    wake.quadraticCurveTo(-4,-31,2,-75);
    wake.quadraticCurveTo(4,-35,6,0);
    wake.closePath();
    this.wake=plate(wake,0xffe4bf,-.25);
    this.wake.material.transparent=true;
    this.wake.material.depthWrite=false;
    this.add(this.wake,steel,edge,plate(ridge,0xf6f6ec,.3),plate(hilt,0xe9af64,.45),plate(grip,0x694355,.6));
    this.scale.setScalar(.76);
  }

  pose(k:Keris,t:number,elevation:number,camera:THREE.Camera,reduced:boolean){
    const resting=k.phase==='idle';
    const bob=reduced?0:Math.sin(t*5)*3;
    const lift=resting?68+bob:51;
    this.screenUp.set(0,1,0).applyQuaternion(camera.quaternion);
    this.towardCamera.set(0,0,1).applyQuaternion(camera.quaternion);
    this.position.set(k.x,elevation,k.y*GROUND_DEPTH)
      .addScaledVector(this.screenUp,lift).addScaledVector(this.towardCamera,31);
    this.quaternion.copy(camera.quaternion);
    this.rotateZ(resting?-.34+bob*.022:Math.atan2(-Math.sin(k.angle),Math.cos(k.angle))-Math.PI/2);
    this.wake.visible=!reduced&&k.phase==='strike';
    this.wake.material.opacity=.48*Math.min(1,k.elapsed*14);
  }
}
