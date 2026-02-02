/**
 * Test suite for hook analysis utility
 */
const fs = require('fs');
const path = require('path');
const { analyzeComponentHooks, findCustomHookFiles, analyzeHooks } = require('../../src/hooks/analysis');

describe('Hook Analysis Utility', () => {
  const testDir = path.join(__dirname, '..', '..', 'examples', 'test-sb8');

  // Mock file system for testing
  const mockComponentFile = `
import React, { useState, useEffect } from 'react';

const MyComponent = ({ title }) => {
  const [count, setCount] = useState(0);
  const [data, setData] = useState([]);

  useEffect(() => {
    fetch('/api/data')
      .then(res => res.json())
      .then(setData);
  }, []);

  return <div>{title}</div>;
};

export default MyComponent;
`;

  const mockCustomHookFile = `
import { useState, useEffect } from 'react';

export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      setStoredValue(value);
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
};

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = async (url) => {
    setLoading(true);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { fetchData, loading, error };
};
`;

  const mockStoryFile = `
import React from 'react';
import MyComponent from './MyComponent';

export default {
  title: 'Example/MyComponent',
  component: MyComponent,
};

export const Primary = {
  args: {
    title: 'Primary Button',
  },
};

export const Secondary = {
  args: {
    title: 'Secondary Button',
  },
};
`;

  beforeEach(() => {
    // Create test directory structure
    if (!fs.existsSync(path.join(testDir, 'test-hooks'))) {
      fs.mkdirSync(path.join(testDir, 'test-hooks'), { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up test files
    const testFiles = [
      path.join(testDir, 'test-hooks', 'MyComponent.tsx'),
      path.join(testDir, 'test-hooks', 'useLocalStorage.ts'),
      path.join(testDir, 'test-hooks', 'MyComponent.stories.tsx'),
    ];
    testFiles.forEach(file => {
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    });
  });

  test('analyzeComponentHooks should detect built-in hooks', () => {
    // Create mock component file
    const filePath = path.join(testDir, 'test-hooks', 'MyComponent.tsx');
    fs.writeFileSync(filePath, mockComponentFile);

    const result = analyzeComponentHooks(filePath);

    expect(result).toHaveProperty('hooks');
    expect(result.hooks.length).toBe(2);
    expect(result.hooks[0].name).toBe('useState');
    expect(result.hooks[1].name).toBe('useEffect');
    expect(result.stats.builtinHooks).toBe(2);
    expect(result.stats.totalHooks).toBe(2);
  });

  test('analyzeComponentHooks should detect custom hooks', () => {
    // Create mock custom hook file
    const filePath = path.join(testDir, 'test-hooks', 'useLocalStorage.ts');
    fs.writeFileSync(filePath, mockCustomHookFile);

    const result = analyzeComponentHooks(filePath);

    expect(result).toHaveProperty('customHooks');
    expect(result.customHooks.length).toBe(2);
    expect(result.customHooks[0].name).toBe('useLocalStorage');
    expect(result.customHooks[1].name).toBe('useApi');
    expect(result.stats.customHooks).toBe(2);
    expect(result.stats.totalHooks).toBe(2);
  });

  test('findCustomHookFiles should find custom hook files', () => {
    // Create mock custom hook files
    const hook1 = path.join(testDir, 'test-hooks', 'useLocalStorage.ts');
    const hook2 = path.join(testDir, 'test-hooks', 'useApi.js');
    const hook3 = path.join(testDir, 'test-hooks', 'ComponentHook.tsx');
    const notHook = path.join(testDir, 'test-hooks', 'MyComponent.tsx');

    fs.writeFileSync(hook1, mockCustomHookFile);
    fs.writeFileSync(hook2, mockCustomHookFile);
    fs.writeFileSync(hook3, mockCustomHookFile);
    fs.writeFileSync(notHook, mockComponentFile);

    const hookFiles = findCustomHookFiles(path.join(testDir, 'test-hooks'));

    expect(hookFiles).toContain(hook1);
    expect(hookFiles).toContain(hook2);
    expect(hookFiles).toContain(hook3);
    expect(hookFiles).not.toContain(notHook);
    expect(hookFiles.length).toBe(3);
  });

  test('analyzeHooks should analyze hooks in a component', () => {
    // Create mock files
    const componentPath = path.join(testDir, 'test-hooks', 'MyComponent.tsx');
    const storyPath = path.join(testDir, 'test-hooks', 'MyComponent.stories.tsx');

    fs.writeFileSync(componentPath, mockComponentFile);
    fs.writeFileSync(storyPath, mockStoryFile);

    const result = analyzeHooks({
      projectDir: testDir,
      storyId: 'Example/MyComponent--Primary',
    });

    expect(result).toHaveProperty('analysis');
    expect(result.analysis.hooks.length).toBe(2);
    expect(result.analysis.hooks[0].name).toBe('useState');
    expect(result.analysis.hooks[1].name).toBe('useEffect');
    expect(result.analysis.statistics.totalComponentsAnalyzed).toBe(1);
    expect(result.analysis.statistics.builtinHooks).toBe(2);
  });

  test('analyzeHooks should filter by specific hook name', () => {
    // Create mock files
    const componentPath = path.join(testDir, 'test-hooks', 'MyComponent.tsx');
    const storyPath = path.join(testDir, 'test-hooks', 'MyComponent.stories.tsx');

    fs.writeFileSync(componentPath, mockComponentFile);
    fs.writeFileSync(storyPath, mockStoryFile);

    const result = analyzeHooks({
      projectDir: testDir,
      hookName: 'useState',
    });

    expect(result.analysis.hooks.length).toBe(1);
    expect(result.analysis.hooks[0].name).toBe('useState');
    expect(result.analysis.hooks[0].type).toBe('builtin');
    expect(result.analysis.hookUsageMap.useState.count).toBe(1);
  });

  test('analyzeHooks should detect hook rule violations', () => {
    // Create mock file with hook in conditional
    const violationFile = `
import React, { useState } from 'react';

const MyComponent = ({ show }) => {
  if (show) {
    const [count, setCount] = useState(0);
  }

  return <div>Content</div>;
};
`;

    const filePath = path.join(testDir, 'test-hooks', 'ViolationComponent.tsx');
    fs.writeFileSync(filePath, violationFile);

    const result = analyzeComponentHooks(filePath);

    expect(result.violations.length).toBe(1);
    expect(result.violations[0].type).toBe('hook-in-conditional');
    expect(result.violations[0].message).toBe('React Hook called inside a conditional');
  });

  test('analyzeHooks should handle non-existent files gracefully', () => {
    const result = analyzeComponentHooks(path.join(testDir, 'test-hooks', 'nonexistent.tsx'));

    expect(result).toHaveProperty('error');
    expect(result.error).toContain('File not found');
  });

  test('analyzeHooks should return comprehensive analysis with dependency chains', () => {
    // Create mock files
    const hook1 = path.join(testDir, 'test-hooks', 'useLocalStorage.ts');
    const hook2 = path.join(testDir, 'test-hooks', 'useApi.ts');
    const component = path.join(testDir, 'test-hooks', 'MyComponent.tsx');
    const story = path.join(testDir, 'test-hooks', 'MyComponent.stories.tsx');

    fs.writeFileSync(hook1, mockCustomHookFile);
    fs.writeFileSync(hook2, mockCustomHookFile);
    fs.writeFileSync(component, mockComponentFile);
    fs.writeFileSync(story, mockStoryFile);

    const result = analyzeHooks({
      projectDir: testDir,
      analyzeChains: true,
    });

    expect(result.analysis.dependencyChains.length).toBe(0); // No custom hook usage in component
    expect(result.analysis.statistics.totalComponentsAnalyzed).toBe(3); // 2 hook files + 1 component
    expect(result.analysis.statistics.customHooks).toBe(2);
    expect(result.analysis.statistics.builtinHooks).toBe(2);
  });
});
```
