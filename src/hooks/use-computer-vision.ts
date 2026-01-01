import { useState, useRef, useCallback, useEffect } from 'react';

interface DetectedObject {
  label: string;
  confidence: number;
  bbox: { x: number; y: number; width: number; height: number };
}

interface FaceDetection {
  x: number;
  y: number;
  width: number;
  height: number;
  landmarks?: { x: number; y: number }[];
  age?: number;
  gender?: string;
  emotion?: string;
}

interface UseComputerVisionReturn {
  isLoading: boolean;
  error: string | null;
  detectObjects: (imageData: ImageData | HTMLImageElement | HTMLCanvasElement) => Promise<DetectedObject[]>;
  detectFaces: (imageData: ImageData | HTMLImageElement | HTMLCanvasElement) => Promise<FaceDetection[]>;
  classifyImage: (imageData: ImageData | HTMLImageElement | HTMLCanvasElement) => Promise<{ label: string; confidence: number }[]>;
  extractText: (imageData: ImageData | HTMLImageElement | HTMLCanvasElement) => Promise<string>;
  analyzeScene: (imageData: ImageData | HTMLImageElement | HTMLCanvasElement) => Promise<{
    objects: DetectedObject[];
    faces: FaceDetection[];
    text: string;
    colors: string[];
    description: string;
  }>;
}

export function useComputerVision(): UseComputerVisionReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>();

  const getCanvas = useCallback(() => {
    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    return canvasRef.current;
  }, []);

  const preprocessImage = useCallback((input: ImageData | HTMLImageElement | HTMLCanvasElement): ImageData => {
    const canvas = getCanvas();
    const ctx = canvas.getContext('2d')!;

    if (input instanceof ImageData) {
      return input;
    }

    canvas.width = input.width || (input as HTMLImageElement).naturalWidth;
    canvas.height = input.height || (input as HTMLImageElement).naturalHeight;
    
    ctx.drawImage(input as any, 0, 0);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }, [getCanvas]);

  // Simple edge detection algorithm
  const detectEdges = useCallback((imageData: ImageData): ImageData => {
    const data = new Uint8ClampedArray(imageData.data);
    const width = imageData.width;
    const height = imageData.height;

    const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
    const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let gx = 0, gy = 0;

        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4;
            const gray = data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114;
            
            gx += gray * sobelX[(ky + 1) * 3 + (kx + 1)];
            gy += gray * sobelY[(ky + 1) * 3 + (kx + 1)];
          }
        }

        const magnitude = Math.sqrt(gx * gx + gy * gy);
        const pixelIdx = (y * width + x) * 4;
        
        data[pixelIdx] = magnitude;
        data[pixelIdx + 1] = magnitude;
        data[pixelIdx + 2] = magnitude;
        data[pixelIdx + 3] = 255;
      }
    }

    return new ImageData(data, width, height);
  }, []);

  // Simple face detection using Viola-Jones-like approach
  const detectFaces = useCallback(async (input: ImageData | HTMLImageElement | HTMLCanvasElement): Promise<FaceDetection[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const imageData = preprocessImage(input);
      const faces: FaceDetection[] = [];

      // Convert to grayscale
      const grayData = new Uint8ClampedArray(imageData.width * imageData.height);
      for (let i = 0; i < imageData.data.length; i += 4) {
        const gray = imageData.data[i] * 0.299 + imageData.data[i + 1] * 0.587 + imageData.data[i + 2] * 0.114;
        grayData[i / 4] = gray;
      }

      // Simple face detection using template matching
      const faceTemplate = [
        [0, 0, 1, 1, 1, 0, 0],
        [0, 1, 1, 1, 1, 1, 0],
        [1, 1, 0, 1, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 1, 1, 0, 1],
        [1, 1, 0, 0, 0, 1, 1],
        [0, 1, 1, 1, 1, 1, 0]
      ];

      const templateSize = 50;
      const step = 10;

      for (let y = 0; y < imageData.height - templateSize; y += step) {
        for (let x = 0; x < imageData.width - templateSize; x += step) {
          let correlation = 0;
          let count = 0;

          for (let ty = 0; ty < faceTemplate.length; ty++) {
            for (let tx = 0; tx < faceTemplate[ty].length; tx++) {
              const imgY = y + Math.floor((ty / faceTemplate.length) * templateSize);
              const imgX = x + Math.floor((tx / faceTemplate[ty].length) * templateSize);
              
              if (imgY < imageData.height && imgX < imageData.width) {
                const pixelValue = grayData[imgY * imageData.width + imgX] / 255;
                correlation += Math.abs(pixelValue - faceTemplate[ty][tx]);
                count++;
              }
            }
          }

          const avgCorrelation = correlation / count;
          if (avgCorrelation < 0.3) { // Threshold for face detection
            faces.push({
              x,
              y,
              width: templateSize,
              height: templateSize,
            });
          }
        }
      }

      return faces;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [preprocessImage]);

  // Simple object detection using color and shape analysis
  const detectObjects = useCallback(async (input: ImageData | HTMLImageElement | HTMLCanvasElement): Promise<DetectedObject[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const imageData = preprocessImage(input);
      const objects: DetectedObject[] = [];

      // Color-based object detection
      const colorRanges = {
        red: { r: [150, 255], g: [0, 100], b: [0, 100] },
        green: { r: [0, 100], g: [150, 255], b: [0, 100] },
        blue: { r: [0, 100], g: [0, 100], b: [150, 255] },
        yellow: { r: [200, 255], g: [200, 255], b: [0, 100] },
      };

      Object.entries(colorRanges).forEach(([color, range]) => {
        const regions = findColorRegions(imageData, range);
        regions.forEach(region => {
          if (region.width > 20 && region.height > 20) {
            objects.push({
              label: `${color} object`,
              confidence: 0.7,
              bbox: region,
            });
          }
        });
      });

      return objects;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [preprocessImage]);

  const findColorRegions = useCallback((imageData: ImageData, colorRange: any) => {
    const regions: { x: number; y: number; width: number; height: number }[] = [];
    const visited = new Set<string>();

    for (let y = 0; y < imageData.height; y++) {
      for (let x = 0; x < imageData.width; x++) {
        const key = `${x},${y}`;
        if (visited.has(key)) continue;

        const idx = (y * imageData.width + x) * 4;
        const r = imageData.data[idx];
        const g = imageData.data[idx + 1];
        const b = imageData.data[idx + 2];

        if (
          r >= colorRange.r[0] && r <= colorRange.r[1] &&
          g >= colorRange.g[0] && g <= colorRange.g[1] &&
          b >= colorRange.b[0] && b <= colorRange.b[1]
        ) {
          const region = floodFill(imageData, x, y, colorRange, visited);
          if (region.width > 10 && region.height > 10) {
            regions.push(region);
          }
        }
      }
    }

    return regions;
  }, []);

  const floodFill = useCallback((imageData: ImageData, startX: number, startY: number, colorRange: any, visited: Set<string>) => {
    const stack = [{ x: startX, y: startY }];
    let minX = startX, maxX = startX, minY = startY, maxY = startY;

    while (stack.length > 0) {
      const { x, y } = stack.pop()!;
      const key = `${x},${y}`;

      if (visited.has(key) || x < 0 || x >= imageData.width || y < 0 || y >= imageData.height) {
        continue;
      }

      const idx = (y * imageData.width + x) * 4;
      const r = imageData.data[idx];
      const g = imageData.data[idx + 1];
      const b = imageData.data[idx + 2];

      if (
        r >= colorRange.r[0] && r <= colorRange.r[1] &&
        g >= colorRange.g[0] && g <= colorRange.g[1] &&
        b >= colorRange.b[0] && b <= colorRange.b[1]
      ) {
        visited.add(key);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);

        stack.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
      }
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }, []);

  const classifyImage = useCallback(async (input: ImageData | HTMLImageElement | HTMLCanvasElement) => {
    setIsLoading(true);
    try {
      const imageData = preprocessImage(input);
      
      // Simple classification based on dominant colors and patterns
      const colorHistogram = analyzeColors(imageData);
      const edgeData = detectEdges(imageData);
      const edgeDensity = calculateEdgeDensity(edgeData);

      const classifications = [];

      if (colorHistogram.green > 0.4) {
        classifications.push({ label: 'nature/landscape', confidence: 0.8 });
      }
      if (colorHistogram.blue > 0.3) {
        classifications.push({ label: 'sky/water', confidence: 0.7 });
      }
      if (edgeDensity > 0.5) {
        classifications.push({ label: 'urban/architecture', confidence: 0.6 });
      }

      return classifications;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [preprocessImage, detectEdges]);

  const analyzeColors = useCallback((imageData: ImageData) => {
    let totalPixels = 0;
    let redCount = 0, greenCount = 0, blueCount = 0;

    for (let i = 0; i < imageData.data.length; i += 4) {
      const r = imageData.data[i];
      const g = imageData.data[i + 1];
      const b = imageData.data[i + 2];

      if (r > g && r > b) redCount++;
      else if (g > r && g > b) greenCount++;
      else if (b > r && b > g) blueCount++;

      totalPixels++;
    }

    return {
      red: redCount / totalPixels,
      green: greenCount / totalPixels,
      blue: blueCount / totalPixels,
    };
  }, []);

  const calculateEdgeDensity = useCallback((edgeData: ImageData) => {
    let edgePixels = 0;
    let totalPixels = 0;

    for (let i = 0; i < edgeData.data.length; i += 4) {
      if (edgeData.data[i] > 128) edgePixels++;
      totalPixels++;
    }

    return edgePixels / totalPixels;
  }, []);

  const extractText = useCallback(async (input: ImageData | HTMLImageElement | HTMLCanvasElement): Promise<string> => {
    // Simplified OCR - in production, you'd use Tesseract.js or similar
    return "OCR not implemented in demo";
  }, []);

  const analyzeScene = useCallback(async (input: ImageData | HTMLImageElement | HTMLCanvasElement) => {
    const [objects, faces, classifications] = await Promise.all([
      detectObjects(input),
      detectFaces(input),
      classifyImage(input),
    ]);

    const imageData = preprocessImage(input);
    const colorAnalysis = analyzeColors(imageData);
    
    const colors = Object.entries(colorAnalysis)
      .filter(([_, value]) => value > 0.1)
      .map(([color]) => color);

    const description = `Scene contains ${objects.length} objects, ${faces.length} faces. Dominant colors: ${colors.join(', ')}.`;

    return {
      objects,
      faces,
      text: await extractText(input),
      colors,
      description,
    };
  }, [detectObjects, detectFaces, classifyImage, preprocessImage, analyzeColors, extractText]);

  return {
    isLoading,
    error,
    detectObjects,
    detectFaces,
    classifyImage,
    extractText,
    analyzeScene,
  };
}