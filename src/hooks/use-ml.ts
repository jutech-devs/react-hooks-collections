import { useState, useCallback, useRef, useEffect } from 'react';

interface MLModel {
  predict: (input: number[]) => Promise<number[]>;
  train?: (inputs: number[][], outputs: number[][]) => Promise<void>;
  save?: () => string;
  load?: (modelData: string) => void;
}

interface NeuralNetworkConfig {
  inputSize: number;
  hiddenLayers: number[];
  outputSize: number;
  learningRate?: number;
  activation?: 'sigmoid' | 'relu' | 'tanh';
}

class SimpleNeuralNetwork implements MLModel {
  private weights: number[][][] = [];
  private biases: number[][] = [];
  private config: Required<NeuralNetworkConfig>;

  constructor(config: NeuralNetworkConfig) {
    this.config = {
      ...config,
      learningRate: config.learningRate || 0.01,
      activation: config.activation || 'sigmoid',
    };

    this.initializeWeights();
  }

  private initializeWeights() {
    const layers = [this.config.inputSize, ...this.config.hiddenLayers, this.config.outputSize];
    this.weights = [];
    this.biases = [];

    for (let i = 0; i < layers.length - 1; i++) {
      const layerWeights: number[][] = [];
      const layerBiases: number[] = [];

      for (let j = 0; j < layers[i + 1]; j++) {
        const neuronWeights: number[] = [];
        for (let k = 0; k < layers[i]; k++) {
          neuronWeights.push(Math.random() * 2 - 1); // Random between -1 and 1
        }
        layerWeights.push(neuronWeights);
        layerBiases.push(Math.random() * 2 - 1);
      }

      this.weights.push(layerWeights);
      this.biases.push(layerBiases);
    }
  }

  private activate(x: number): number {
    switch (this.config.activation) {
      case 'relu':
        return Math.max(0, x);
      case 'tanh':
        return Math.tanh(x);
      case 'sigmoid':
      default:
        return 1 / (1 + Math.exp(-x));
    }
  }

  private activateDerivative(x: number): number {
    switch (this.config.activation) {
      case 'relu':
        return x > 0 ? 1 : 0;
      case 'tanh':
        const tanh = Math.tanh(x);
        return 1 - tanh * tanh;
      case 'sigmoid':
      default:
        const sigmoid = this.activate(x);
        return sigmoid * (1 - sigmoid);
    }
  }

  async predict(input: number[]): Promise<number[]> {
    let activations = [...input];

    for (let layer = 0; layer < this.weights.length; layer++) {
      const newActivations: number[] = [];

      for (let neuron = 0; neuron < this.weights[layer].length; neuron++) {
        let sum = this.biases[layer][neuron];
        
        for (let i = 0; i < activations.length; i++) {
          sum += activations[i] * this.weights[layer][neuron][i];
        }

        newActivations.push(this.activate(sum));
      }

      activations = newActivations;
    }

    return activations;
  }

  async train(inputs: number[][], outputs: number[][]): Promise<void> {
    for (let epoch = 0; epoch < 100; epoch++) {
      for (let i = 0; i < inputs.length; i++) {
        await this.backpropagate(inputs[i], outputs[i]);
      }
    }
  }

  private async backpropagate(input: number[], target: number[]): Promise<void> {
    // Forward pass
    const layerOutputs: number[][] = [input];
    let activations = [...input];

    for (let layer = 0; layer < this.weights.length; layer++) {
      const newActivations: number[] = [];

      for (let neuron = 0; neuron < this.weights[layer].length; neuron++) {
        let sum = this.biases[layer][neuron];
        
        for (let i = 0; i < activations.length; i++) {
          sum += activations[i] * this.weights[layer][neuron][i];
        }

        newActivations.push(this.activate(sum));
      }

      activations = newActivations;
      layerOutputs.push([...activations]);
    }

    // Backward pass
    const errors: number[][] = [];
    
    // Output layer error
    const outputError: number[] = [];
    for (let i = 0; i < target.length; i++) {
      outputError.push(target[i] - activations[i]);
    }
    errors.unshift(outputError);

    // Hidden layer errors
    for (let layer = this.weights.length - 2; layer >= 0; layer--) {
      const layerError: number[] = [];
      
      for (let neuron = 0; neuron < this.weights[layer].length; neuron++) {
        let error = 0;
        
        for (let nextNeuron = 0; nextNeuron < this.weights[layer + 1].length; nextNeuron++) {
          error += errors[0][nextNeuron] * this.weights[layer + 1][nextNeuron][neuron];
        }
        
        layerError.push(error);
      }
      
      errors.unshift(layerError);
    }

    // Update weights and biases
    for (let layer = 0; layer < this.weights.length; layer++) {
      for (let neuron = 0; neuron < this.weights[layer].length; neuron++) {
        const output = layerOutputs[layer + 1][neuron];
        const delta = errors[layer + 1][neuron] * this.activateDerivative(output);

        for (let weight = 0; weight < this.weights[layer][neuron].length; weight++) {
          const input = layerOutputs[layer][weight];
          this.weights[layer][neuron][weight] += this.config.learningRate * delta * input;
        }

        this.biases[layer][neuron] += this.config.learningRate * delta;
      }
    }
  }

  save(): string {
    return JSON.stringify({
      weights: this.weights,
      biases: this.biases,
      config: this.config,
    });
  }

  load(modelData: string): void {
    const data = JSON.parse(modelData);
    this.weights = data.weights;
    this.biases = data.biases;
    this.config = data.config;
  }
}

interface UseMLReturn {
  model: MLModel | null;
  isTraining: boolean;
  isLoaded: boolean;
  accuracy: number | null;
  createModel: (config: NeuralNetworkConfig) => void;
  trainModel: (inputs: number[][], outputs: number[][]) => Promise<void>;
  predict: (input: number[]) => Promise<number[] | null>;
  saveModel: () => string | null;
  loadModel: (modelData: string) => void;
  testModel: (testInputs: number[][], testOutputs: number[][]) => Promise<number>;
}

export function useML(): UseMLReturn {
  const [model, setModel] = useState<MLModel | null>(null);
  const [isTraining, setIsTraining] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);

  const createModel = useCallback((config: NeuralNetworkConfig) => {
    const newModel = new SimpleNeuralNetwork(config);
    setModel(newModel);
    setIsLoaded(true);
  }, []);

  const trainModel = useCallback(async (inputs: number[][], outputs: number[][]) => {
    if (!model) return;

    setIsTraining(true);
    try {
      await model.train!(inputs, outputs);
    } finally {
      setIsTraining(false);
    }
  }, [model]);

  const predict = useCallback(async (input: number[]): Promise<number[] | null> => {
    if (!model) return null;
    return await model.predict(input);
  }, [model]);

  const saveModel = useCallback((): string | null => {
    if (!model?.save) return null;
    return model.save();
  }, [model]);

  const loadModel = useCallback((modelData: string) => {
    if (!model?.load) return;
    model.load(modelData);
    setIsLoaded(true);
  }, [model]);

  const testModel = useCallback(async (testInputs: number[][], testOutputs: number[][]): Promise<number> => {
    if (!model) return 0;

    let correct = 0;
    
    for (let i = 0; i < testInputs.length; i++) {
      const prediction = await model.predict(testInputs[i]);
      const expected = testOutputs[i];
      
      // Simple accuracy for classification (argmax)
      const predictedClass = prediction.indexOf(Math.max(...prediction));
      const expectedClass = expected.indexOf(Math.max(...expected));
      
      if (predictedClass === expectedClass) {
        correct++;
      }
    }

    const acc = correct / testInputs.length;
    setAccuracy(acc);
    return acc;
  }, [model]);

  return {
    model,
    isTraining,
    isLoaded,
    accuracy,
    createModel,
    trainModel,
    predict,
    saveModel,
    loadModel,
    testModel,
  };
}