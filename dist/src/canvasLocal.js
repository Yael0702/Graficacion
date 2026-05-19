export class CanvasLocal {
    constructor(g, canvas) {
        this.graphics = g;
        this.rWidth = 12;
        this.rHeight = 8;
        this.maxX = canvas.width - 1;
        this.maxY = canvas.height - 1;
        this.pixelSize = Math.max(this.rWidth / this.maxX, this.rHeight / this.maxY);
        this.centerX = this.maxX / 2;
        this.centerY = this.maxY / 2;
        this.expression = "Math.sin(x)";
        this.evaluator = null;
        this.showAxes = true;
        this.showGrid = true;
        this.setFunction(this.expression);
    }
    iX(x) { return Math.round(this.centerX + x / this.pixelSize); }
    iY(y) { return Math.round(this.centerY - y / this.pixelSize); }
    toRealX(pixelX) { return (pixelX - this.centerX) * this.pixelSize; }
    toRealY(pixelY) { return (this.centerY - pixelY) * this.pixelSize; }
    drawLine(x1, y1, x2, y2) {
        this.graphics.beginPath();
        this.graphics.moveTo(x1, y1);
        this.graphics.lineTo(x2, y2);
        this.graphics.closePath();
        this.graphics.stroke();
    }
    /*fx(x:number):number {
      return Math.sin(x*2.5);
    }*/
    clearCanvas() {
        this.graphics.clearRect(0, 0, this.maxX + 1, this.maxY + 1);
        this.graphics.fillStyle = "#09111f";
        this.graphics.fillRect(0, 0, this.maxX + 1, this.maxY + 1);
    }
    updateMetrics() {
        this.pixelSize = Math.max(this.rWidth / this.maxX, this.rHeight / this.maxY);
        this.centerX = this.maxX / 2;
        this.centerY = this.maxY / 2;
    }
    validateExpression(expression) {
        const text = expression.trim();
        if (!text) {
            throw new Error("Escribe una funcion antes de graficar.");
        }
        if (/[=;\[\]{}]/.test(text)) {
            throw new Error("Usa una expresion sencilla como Math.sin(x) o x**2.");
        }
        const forbiddenWords = /(window|document|globalThis|Function|eval|constructor|fetch|alert|prompt)/i;
        if (forbiddenWords.test(text)) {
            throw new Error("La expresion usa palabras no permitidas.");
        }
        const invalidChars = /[^0-9xX+\-*/().,\sA-Za-z_]/;
        if (invalidChars.test(text)) {
            throw new Error("La expresion tiene caracteres no validos.");
        }
        const allowedWords = new Set([
            "x",
            "Math",
            "sin",
            "cos",
            "tan",
            "log",
            "sqrt",
            "abs",
            "exp",
            "PI",
            "E"
        ]);
        const words = text.match(/[A-Za-z_]+/g) || [];
        for (const word of words) {
            if (!allowedWords.has(word)) {
                throw new Error("Solo se permiten x y funciones basicas de Math.");
            }
        }
        let normalizedText = text.replace(/\bX\b/g, "x");
        const shortFunctions = ["sin", "cos", "tan", "log", "sqrt", "abs", "exp"];
        for (const shortFunction of shortFunctions) {
            const pattern = new RegExp(`(^|[^.\\w])${shortFunction}\\s*\\(`, "g");
            normalizedText = normalizedText.replace(pattern, `$1Math.${shortFunction}(`);
        }
        return normalizedText;
    }
    createEvaluator(expression) {
        const safeExpression = this.validateExpression(expression);
        const fn = new Function("x", `return ${safeExpression};`);
        return (x) => {
            const value = fn(x);
            if (typeof value !== "number" || Number.isNaN(value)) {
                return NaN;
            }
            return value;
        };
    }
    getGridStep(span) {
        const roughStep = span / 10;
        const power = Math.pow(10, Math.floor(Math.log10(roughStep)));
        const normalized = roughStep / power;
        if (normalized < 1.5) {
            return power;
        }
        if (normalized < 3) {
            return 2 * power;
        }
        if (normalized < 7) {
            return 5 * power;
        }
        return 10 * power;
    }
    drawGrid() {
        if (!this.showGrid) {
            return;
        }
        const xMin = this.toRealX(0);
        const xMax = this.toRealX(this.maxX);
        const yMin = this.toRealY(this.maxY);
        const yMax = this.toRealY(0);
        const xStep = this.getGridStep(this.rWidth);
        const yStep = this.getGridStep(this.rHeight);
        this.graphics.strokeStyle = "#1f344e";
        this.graphics.lineWidth = 1;
        for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
            this.drawLine(this.iX(x), this.iY(yMin), this.iX(x), this.iY(yMax));
        }
        for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
            this.drawLine(this.iX(xMin), this.iY(y), this.iX(xMax), this.iY(y));
        }
    }
    drawAxes() {
        if (!this.showAxes) {
            return;
        }
        const xMin = this.toRealX(0);
        const xMax = this.toRealX(this.maxX);
        const yMin = this.toRealY(this.maxY);
        const yMax = this.toRealY(0);
        this.graphics.strokeStyle = "#9dc4ff";
        this.graphics.fillStyle = "#cfe1ff";
        this.graphics.lineWidth = 1.5;
        this.graphics.font = "12px Arial";
        /* this.drawLine(this.iX(-3), this.iY(0), this.iX(3), this.iY(0));
         this.drawLine(this.iX(0), this.iY(2), this.iX(0), this.iY(-2));
     
     
         //dibuja la cuadricula
         //this.graphics.strokeStyle = 'lightgray';
         //for (let x = -3; x <= 3; x+=0.25){
         //  this.drawLine(this.iX(x), this.iY(-2), this.iX(x), this.iY(2));
         //}
         //for (let y = -2; y <= 2; y+=0.25){
         //  this.drawLine(this.iX(-3), this.iY(y), this.iX(3), this.iY(y));
         //}
         //dibuja las divisiones
         //this.graphics.strokeStyle = 'black';
         //for (let x = -3; x <= 3; x++){
         //  this.drawLine(this.iX(x), this.iY(-0.1), this.iX(x), this.iY(0.1));
         //  this.graphics.strokeText(x+"", this.iX(x-0.1), this.iY(-0.2));
         //}
         //for (let y = -2; y <= 2; y++){
         //  this.drawLine(this.iX(-0.1), this.iY(y), this.iX(0.1), this.iY(y));
         //}
         //this.graphics.strokeText("X", this.iX(2.9), this.iY(0.2));
         //this.graphics.strokeText("Y", this.iX(-0.2), this.iY(1.8)); */
        this.drawLine(this.iX(xMin), this.iY(0), this.iX(xMax), this.iY(0));
        this.drawLine(this.iX(0), this.iY(yMin), this.iX(0), this.iY(yMax));
        const xStep = this.getGridStep(this.rWidth);
        const yStep = this.getGridStep(this.rHeight);
        for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
            this.drawLine(this.iX(x), this.iY(-0.12 * yStep), this.iX(x), this.iY(0.12 * yStep));
            if (Math.abs(x) > 0.0001) {
                this.graphics.fillText(Number(x.toFixed(2)).toString(), this.iX(x) + 4, this.iY(0) - 6);
            }
        }
        for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
            this.drawLine(this.iX(-0.12 * xStep), this.iY(y), this.iX(0.12 * xStep), this.iY(y));
            if (Math.abs(y) > 0.0001) {
                this.graphics.fillText(Number(y.toFixed(2)).toString(), this.iX(0) + 6, this.iY(y) - 4);
            }
        }
        this.graphics.fillText("0", this.iX(0) + 6, this.iY(0) - 6);
        this.graphics.fillText("X", this.iX(xMax) - 18, this.iY(0) - 8);
        this.graphics.fillText("Y", this.iX(0) + 8, this.iY(yMax) + 18);
    }
    drawFunction() {
        if (!this.evaluator) {
            return;
        }
        this.graphics.strokeStyle = "#ff8f6b";
        this.graphics.lineWidth = 2.4;
        this.graphics.beginPath();
        let firstPoint = true;
        let previousValid = false;
        //dibujar la funcion
        /*this.graphics.strokeStyle = 'red';
        let paso: number = 0.1;
        for (let x = -3; x <= 3; x+=paso){
          this.drawLine(this.iX(x), this.iY(this.fx(x)), this.iX(x+paso), this.iY(this.fx(x+paso)));
        }*/
        for (let pixelX = 0; pixelX <= this.maxX; pixelX++) {
            const realX = this.toRealX(pixelX);
            const realY = this.evaluator(realX);
            if (!Number.isFinite(realY)) {
                previousValid = false;
                continue;
            }
            const screenY = this.iY(realY);
            if (screenY < -1000 || screenY > this.maxY + 1000) {
                previousValid = false;
                continue;
            }
            if (firstPoint || !previousValid) {
                this.graphics.moveTo(pixelX, screenY);
                firstPoint = false;
            }
            else {
                this.graphics.lineTo(pixelX, screenY);
            }
            previousValid = true;
        }
        this.graphics.stroke();
    }
    setFunction(expression) {
        this.evaluator = this.createEvaluator(expression);
        this.expression = expression.trim();
    }
    getExpression() {
        return this.expression;
    }
    setDisplayOptions(showAxes, showGrid) {
        this.showAxes = showAxes;
        this.showGrid = showGrid;
    }
    getViewData() {
        return {
            xMin: this.toRealX(0),
            xMax: this.toRealX(this.maxX),
            yMin: this.toRealY(this.maxY),
            yMax: this.toRealY(0)
        };
    }
    zoom(factor) {
        if (factor <= 0) {
            return;
        }
        this.rWidth *= factor;
        this.rHeight *= factor;
        this.updateMetrics();
    }
    zoomAt(factor, pixelX, pixelY) {
        if (factor <= 0) {
            return;
        }
        const anchorX = this.toRealX(pixelX);
        const anchorY = this.toRealY(pixelY);
        const left = anchorX - this.toRealX(0);
        const right = this.toRealX(this.maxX) - anchorX;
        const bottom = anchorY - this.toRealY(this.maxY);
        const top = this.toRealY(0) - anchorY;
        const newLeft = left * factor;
        const newRight = right * factor;
        const newBottom = bottom * factor;
        const newTop = top * factor;
        this.rWidth = newLeft + newRight;
        this.rHeight = newBottom + newTop;
        this.updateMetrics();
        const newAnchorPixelX = this.iX(anchorX);
        const newAnchorPixelY = this.iY(anchorY);
        this.centerX += pixelX - newAnchorPixelX;
        this.centerY += pixelY - newAnchorPixelY;
    }
    resetView() {
        this.rWidth = 12;
        this.rHeight = 8;
        this.updateMetrics();
    }
    paint() {
        this.clearCanvas();
        this.drawGrid();
        this.drawAxes();
        this.drawFunction();
        /*this.graphics.strokeStyle = 'red';
        this.drawLine(this.iX(0), this.iY(0), this.iX(2), this.iY(0));
        this.drawLine(this.iX(2), this.iY(0), this.iX(1), this.iY(1.5));
        this.drawLine(this.iX(1), this.iY(1.5), this.iX(0), this.iY(0));*/
        //this.drawLine(320, 40, 480, 400);
        //this.drawLine(320, 40, 140, 400);
        //this.drawLine(140, 400, 480, 400);
        /* let lado = 1;
        let side = 0.95 * lado;
        let sideHalf = 0.5 * side;
        let xCenter = 320;
        let yCenter = 240;
          
        let h = sideHalf * Math.sqrt(3);
        let xA, yA, xB, yB, xC, yC,
        xA1, yA1, xB1, yB1, xC1, yC1, p, q;
         q = 0.05;
        p = 1 - q;
        xA = xCenter - sideHalf;
        yA = yCenter - 0.5 * h;
        xB = xCenter + sideHalf;
        yB = yA;
        xC = xCenter;
        yC = yCenter + 0.5 * h;
        let xD = xCenter - sideHalf;
        let yD = yCenter + 0.5 * h;
    
    
        for (let m = 0; m < 4; m++){
          for (let n = 0; n < 4; n++){
            xA = n * lado - sideHalf;
            yA = m * lado - sideHalf;
            xB = n * lado + sideHalf;
            yB = yA;
            xC = n * lado + sideHalf;
            yC = m * lado + sideHalf;
            xD = n * lado - sideHalf;
            yD = yC; 
            for (let i = 0; i < 20; i++){
              this.drawLine(this.iX(xA), this.iY(yA), this.iX(xB), this.iY(yB));
              this.drawLine(this.iX(xB), this.iY(yB), this.iX(xC), this.iY(yC));
              this.drawLine(this.iX(xC), this.iY(yC), this.iX(xD), this.iY(yD));
              this.drawLine(this.iX(xD), this.iY(yD), this.iX(xA), this.iY(yA));
    
              let xA1 = p * xA + q * xB;
              let yA1 = p * yA + q * yB;
              let xB1 = p * xB + q * xC;
              let yB1 = p * yB + q * yC;
              let xC1 = p * xC + q * xD;
              let yC1 = p * yC + q * yD;
              let xD1 = p * xD + q * xA;
              let yD1 = p * yD + q * yA;
    
              xA = xA1; yA = yA1;
              xB = xB1; yB = yB1;
              xC = xC1; yC = yC1;
              xD = xD1; yD = yD1;
            }
          }
        } */
        /* for (let i = 0; i < 50; i++){
            this.drawLine(xA, yA, xB, yB);
            this.drawLine(xB, yB, xC, yC);
            this.drawLine(xC, yC, xA, yA);
            xA1 = p * xA + q * xB;
            yA1 = p * yA + q * yB;
            xB1 = p * xB + q * xC;
            yB1 = p * yB + q * yC;
            xC1 = p * xC + q * xA;
            yC1 = p * yC + q * yA;
            xA = xA1; xB = xB1; xC = xC1;
            yA = yA1; yB = yB1; yC = yC1;
        } */
    }
}
