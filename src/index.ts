import { Obj3D } from './Obj3D.js';
import { CvWireframe } from './CvWireFrame.js';

interface DatVertex {
  id: number;
  x: number;
  y: number;
  z: number;
}

interface DatModel {
  vertices: DatVertex[];
  faces: string[];
}

interface GroupRange {
  name: string;
  start: number;
  end: number;
}

const canvas = <HTMLCanvasElement>document.getElementById('circlechart');
const graphics = <CanvasRenderingContext2D>canvas.getContext('2d');
const fileInput = <HTMLInputElement>document.getElementById('file-input');
const openButton = <HTMLButtonElement>document.getElementById('open-lid');
const closeButton = <HTMLButtonElement>document.getElementById('close-lid');
const animateButton = <HTMLButtonElement>document.getElementById('animate-lid');
const resetButton = <HTMLButtonElement>document.getElementById('reset-view');
const eyeDown = <HTMLButtonElement>document.getElementById('eyeDown');
const eyeUp = <HTMLButtonElement>document.getElementById('eyeUp');
const eyeLeft = <HTMLButtonElement>document.getElementById('eyeLeft');
const eyeRight = <HTMLButtonElement>document.getElementById('eyeRight');
const incrDist = <HTMLButtonElement>document.getElementById('incrDist');
const decrDist = <HTMLButtonElement>document.getElementById('decrDist');
const fileContent = <HTMLPreElement>document.getElementById('contenido-archivo');
const statusText = <HTMLParagraphElement>document.getElementById('status-text');

const lidGroups = ['Tapa', 'Pantalla', 'Logo_tapa_', 'Logo_frontal'];
const lidReferenceGroups = ['Tapa', 'Pantalla'];

let modelText = '';
let currentLidAngle = 78;
let viewTheta = 0.30;
let viewPhi = 1.3;
let viewRhoFactor = 3;
let animationId = 0;
let animationDirection = -1;

function parseDat(content: string): DatModel {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const facesIndex = lines.findIndex((line) => line.toLowerCase() === 'faces:');

  if (facesIndex === -1) {
    throw new Error('El archivo no tiene la seccion Faces:');
  }

  const vertices = lines.slice(0, facesIndex)
    .map((line) => line.split(/\s+/))
    .filter((parts) => parts.length >= 4 && parts.slice(0, 4).every((value) => Number.isFinite(Number(value))))
    .map((parts) => ({
      id: Number(parts[0]),
      x: Number(parts[1]),
      y: Number(parts[2]),
      z: Number(parts[3])
    }));

  const faces = lines.slice(facesIndex + 1)
    .filter((line) => /^-?\d/.test(line));

  return { vertices, faces };
}

function serializeDat(model: DatModel): string {
  const vertices = model.vertices.map((vertex) =>
    `${vertex.id} ${vertex.x.toFixed(5)} ${vertex.y.toFixed(5)} ${vertex.z.toFixed(5)}`
  );

  return `${vertices.join('\n')}\nFaces:\n${model.faces.join('\n')}\n`;
}

function parseStructuredRanges(content: string): GroupRange[] {
  const ranges: GroupRange[] = [];
  const pattern = /^#\s*Colección:\s*(.+?)\s*\(Vértices\s+(\d+)-(\d+)\)/i;

  for (const line of content.split(/\r?\n/)) {
    const match = line.trim().match(pattern);

    if (match) {
      ranges.push({
        name: match[1].trim(),
        start: Number(match[2]),
        end: Number(match[3])
      });
    }
  }

  return ranges;
}

function getGroupIds(ranges: GroupRange[], groupNames: string[]): Set<number> {
  const ids = new Set<number>();

  for (const range of ranges) {
    if (groupNames.indexOf(range.name) === -1) continue;

    for (let id = range.start; id <= range.end; id++) {
      ids.add(id);
    }
  }

  return ids;
}

function getHingeCenter(vertices: DatVertex[]) {
  const minY = Math.min(...vertices.map((vertex) => vertex.y));
  const hingePoints = vertices.filter((vertex) => vertex.y <= minY + 0.08);
  const total = hingePoints.reduce(
    (result, vertex) => ({ y: result.y + vertex.y, z: result.z + vertex.z }),
    { y: 0, z: 0 }
  );

  return {
    y: total.y / hingePoints.length,
    z: total.z / hingePoints.length
  };
}

function getLidRawAngle(vertices: DatVertex[]) {
  const hinge = getHingeCenter(vertices);
  const maxY = Math.max(...vertices.map((vertex) => vertex.y));
  const farPoints = vertices.filter((vertex) => vertex.y >= maxY - 0.08);
  const far = farPoints.reduce(
    (result, vertex) => ({ y: result.y + vertex.y, z: result.z + vertex.z }),
    { y: 0, z: 0 }
  );
  const farY = far.y / farPoints.length;
  const farZ = far.z / farPoints.length;

  return Math.atan2(farY - hinge.y, farZ - hinge.z) * 180 / Math.PI;
}

function rotateLid(model: DatModel, ranges: GroupRange[], targetAngle: number): DatModel {
  const lidIds = getGroupIds(ranges, lidGroups);
  const referenceIds = getGroupIds(ranges, lidReferenceGroups);

  if (lidIds.size === 0 || referenceIds.size === 0) return model;

  const referenceVertices = model.vertices.filter((vertex) => referenceIds.has(vertex.id));
  const hinge = getHingeCenter(referenceVertices);
  const rawAngle = getLidRawAngle(referenceVertices);
  const radians = (rawAngle - targetAngle) * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  return {
    vertices: model.vertices.map((vertex) => {
      if (!lidIds.has(vertex.id)) return vertex;

      const relativeY = vertex.y - hinge.y;
      const relativeZ = vertex.z - hinge.z;

      return {
        ...vertex,
        y: hinge.y + relativeY * cos - relativeZ * sin,
        z: hinge.z + relativeY * sin + relativeZ * cos
      };
    }),
    faces: [...model.faces]
  };
}

function convertForViewer(model: DatModel): DatModel {
  return {
    vertices: model.vertices.map((vertex) => ({
      ...vertex,
      y: vertex.z,
      z: vertex.y
    })),
    faces: [...model.faces]
  };
}

function renderScene() {
  if (!modelText) return;

  try {
    const ranges = parseStructuredRanges(modelText);
    const originalModel = parseDat(modelText);
    const model = rotateLid(originalModel, ranges, currentLidAngle);
    const viewerModel = convertForViewer(model);
    const object = new Obj3D();

    object.read(serializeDat(viewerModel));
    object.theta = viewTheta;
    object.phi = viewPhi;
    object.rho = Math.min(object.rhoMax, Math.max(object.rhoMin, object.rhoMin * viewRhoFactor));

    const view = new CvWireframe(graphics, canvas);
    view.setObj(object);
    view.paint();

    const lidVertices = getGroupIds(ranges, lidGroups).size;
    statusText.textContent = ranges.length > 0
      ? `Vertices: ${model.vertices.length} | Tapa: ${lidVertices} | Angulo: ${Math.round(currentLidAngle)}°`
      : `Vertices: ${model.vertices.length} | El archivo no tiene grupos para mover la tapa`;
  } catch (error) {
    statusText.textContent = error instanceof Error ? error.message : 'No se pudo leer el archivo';
  }
}

function stopAnimation() {
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = 0;
  }

  animateButton.textContent = 'Animar tapa';
}

function setLidAngle(angle: number) {
  currentLidAngle = angle;
  renderScene();
}

function animateLid() {
  const tick = () => {
    currentLidAngle += animationDirection * 1.5;

    if (currentLidAngle >= 78) {
      currentLidAngle = 78;
      animationDirection = -1;
    }

    if (currentLidAngle <= 0) {
      currentLidAngle = 0;
      animationDirection = 1;
    }

    renderScene();
    animationId = requestAnimationFrame(tick);
  };

  animateButton.textContent = 'Pausar';
  animationId = requestAnimationFrame(tick);
}

function updateView(dTheta: number, dPhi: number, rhoFactor: number) {
  viewTheta += dTheta;
  viewPhi += dPhi;
  viewRhoFactor *= rhoFactor;
  renderScene();
}

function loadFile(file: File) {
  const reader = new FileReader();

  reader.onload = (event) => {
    stopAnimation();
    modelText = String(event.target?.result ?? '');
    fileContent.textContent = modelText;
    currentLidAngle = 78;
    renderScene();
  };

  reader.readAsText(file);
}

async function loadDefaultModel() {
  modelText = await fetch('./data/Laptop2_estructurado.txt').then((response) => response.text());
  fileContent.textContent = modelText;
  renderScene();
}

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) loadFile(file);
}, false);

openButton.addEventListener('click', () => {
  stopAnimation();
  setLidAngle(78);
}, false);

closeButton.addEventListener('click', () => {
  stopAnimation();
  setLidAngle(0);
}, false);

animateButton.addEventListener('click', () => {
  if (animationId) stopAnimation();
  else animateLid();
}, false);

resetButton.addEventListener('click', () => {
  stopAnimation();
  currentLidAngle = 78;
  viewTheta = 0.30;
  viewPhi = 1.3;
  viewRhoFactor = 3;
  renderScene();
}, false);

eyeDown.addEventListener('click', () => updateView(0, 0.1, 1), false);
eyeUp.addEventListener('click', () => updateView(0, -0.1, 1), false);
eyeLeft.addEventListener('click', () => updateView(-0.1, 0, 1), false);
eyeRight.addEventListener('click', () => updateView(0.1, 0, 1), false);
incrDist.addEventListener('click', () => updateView(0, 0, 1.2), false);
decrDist.addEventListener('click', () => updateView(0, 0, 0.85), false);

loadDefaultModel();
