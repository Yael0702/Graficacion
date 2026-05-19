import { CanvasLocal } from './canvasLocal.js';

let canvas: HTMLCanvasElement;
let graphics: CanvasRenderingContext2D;

canvas = <HTMLCanvasElement>document.getElementById('circlechart');
graphics = <CanvasRenderingContext2D>canvas.getContext('2d');

const miCanvas:CanvasLocal = new CanvasLocal(graphics, canvas);
const functionInput = <HTMLInputElement>document.getElementById('function-input');
const drawButton = <HTMLButtonElement>document.getElementById('draw-button');
const zoomInButton = <HTMLButtonElement>document.getElementById('zoom-in');
const zoomOutButton = <HTMLButtonElement>document.getElementById('zoom-out');
const resetButton = <HTMLButtonElement>document.getElementById('reset-view');
const exampleButton = <HTMLButtonElement>document.getElementById('example-button');
const statusText = <HTMLSpanElement>document.getElementById('status-text');
const activeFunction = <HTMLSpanElement>document.getElementById('active-function');
const errorText = <HTMLParagraphElement>document.getElementById('error-text');
const showAxesCheckbox = <HTMLInputElement>document.getElementById('show-axes');
const showGridCheckbox = <HTMLInputElement>document.getElementById('show-grid');

function updateStatus() {
  const view = miCanvas.getViewData();
  activeFunction.textContent = miCanvas.getExpression();
  statusText.textContent = `x: ${view.xMin.toFixed(2)} a ${view.xMax.toFixed(2)} | y: ${view.yMin.toFixed(2)} a ${view.yMax.toFixed(2)}`;
}

function redrawCanvas() {
  miCanvas.setDisplayOptions(showAxesCheckbox.checked, showGridCheckbox.checked);
  miCanvas.paint();
  updateStatus();
}

function renderFunction() {
  try {
    miCanvas.setFunction(functionInput.value);
    redrawCanvas();
    errorText.textContent = "";
  } catch (error) {
    if (error instanceof Error) {
      errorText.textContent = error.message;
    } else {
      errorText.textContent = "No se pudo interpretar la funcion.";
    }
  }
}

drawButton.addEventListener('click', renderFunction);

functionInput.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key === 'Enter') {
    renderFunction();
  }
});

zoomInButton.addEventListener('click', () => {
  miCanvas.zoom(0.8);
  redrawCanvas();
});

zoomOutButton.addEventListener('click', () => {
  miCanvas.zoom(1.25);
  redrawCanvas();
});

resetButton.addEventListener('click', () => {
  miCanvas.resetView();
  redrawCanvas();
});

exampleButton.addEventListener('click', () => {
  functionInput.value = 'Math.cos(x) * x';
  renderFunction();
});

canvas.addEventListener('wheel', (event: WheelEvent) => {
  event.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const pixelX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const pixelY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  const factor = event.deltaY < 0 ? 0.9 : 1.1;

  miCanvas.zoomAt(factor, pixelX, pixelY);
  redrawCanvas();
});

showAxesCheckbox.addEventListener('change', redrawCanvas);
showGridCheckbox.addEventListener('change', redrawCanvas);

functionInput.value = miCanvas.getExpression();
redrawCanvas();
