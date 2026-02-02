/**
 * Hook Analysis Utility
 * Analyzes React hooks usage patterns, dependencies, and violations
 */

const fs = require('fs');
const path = require('path');
const regex = require('regex');

/**
 * Regular expressions for detecting React hooks and patterns
 */
const HOOK_PATTERNS = {
  // Built-in React hooks
  useState: /\buseState\s*\(/g,
  useEffect: /\buseEffect\s*\(/g,
  useContext: /\buseContext\s*\(/g,
  useReducer: /\buseReducer\s*\(/g,
  useCallback: /\buseCallback\s*\(/g,
  useMemo: /\buseMemo\s*\(/g,
  useRef: /\buseRef\s*\(/g,
  useImperativeHandle: /\buseImperativeHandle\s*\(/g,
  useLayoutEffect: /\buseLayoutEffect\s*\(/g,
  useDebugValue: /\buseDebugValue\s*\(/g,

  // Custom hook detection (functions starting with 'use')
  customHook: /\bfunction\s+use[A-Z]\w*\s*\(/g,
  customHookArrow: /\bconst\s+use[A-Z]\w*\s*=\s*\(.*?\)\s*=>/g,

  // Hook calls in component functions
  hookCall: /\b(use[A-Z]\w*)\s*\(/g,

  // Hook rule violations
  hookInLoop: /for\s*\(.*?\)\s*{[^}]*\buse[A-Z]\w*\s*\(/g,
  hookInConditional: /if\s*\(.*?\)\s*{[^}]*\buse[A-Z]\w*\s*\(/g,
  hookOutsideComponent: /function\s+\w+\s*\([^)]*\)\s*{[^}]*\buse[A-Z]\w*\s*\(/g,
};

/**
 * Analyze a component file for hook usage and patterns
 * @param {string} filePath - Path to the component file
 * @returns {Object} Hook analysis results
 */
function analyzeComponentHooks(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return { error: `File not found: ${filePath}` };
    }

    const content = fs.readFileSync(filePath, 'utf8');
    const analysis = {
      filePath,
      hooks: [],
      customHooks: [],
      hookCalls: [],
      violations: [],
      dependencyChains: [],
      stats: {
        totalHooks: 0,
        builtinHooks: 0,
        customHooks: 0,
        ruleViolations: 0
      }
    };

    // Extract all hook calls
    let match;
    const builtInHooks = [
      'useState', 'useEffect', 'useContext', 'useReducer',
      'useCallback', 'useMemo', 'useRef', 'useImperativeHandle',
      'useLayoutEffect', 'useDebugValue'
    ];

    // Find all hook calls
    for (const hookName of builtInHooks) {
      while ((match = HOOK_PATTERNS[hookName.toLowerCase()].exec(content)) !== null) {
        analysis.hooks.push({
          type: 'builtin',
          name: hookName,
          line: content.substring(0, match.index).split('\n').length,
          position: match.index,
          call: match[0]
        });
        analysis.stats.builtinHooks++;
        analysis.stats.totalHooks++;
        analysis.hookCalls.push({
          name: hookName,
          line: content.substring(0, match.index).split('\n').length,
          call: match[0]
        });
      }
    }

    // Find custom hooks (functions starting with 'use')
    while ((match = HOOK_PATTERNS.customHook.exec(content)) !== null) {
      const hookName = match[0].match(/function\s+(use[A-Z]\w*)/)[1];
      analysis.customHooks.push({
        name: hookName,
        line: content.substring(0, match.index).split('\n').length,
        position: match.index,
        definition: match[0]
      });
      analysis.stats.customHooks++;
      analysis.stats.totalHooks++;
    }

    // Find custom hooks with arrow syntax
    while ((match = HOOK_PATTERNS.customHookArrow.exec(content)) !== null) {
      const hookName = match[0].match(/const\s+(use[A-Z]\w*)/)[1];
      analysis.customHooks.push({
        name: hookName,
        line: content.substring(0, match.index).split('\n').length,
        position: match.index,
        definition: match[0]
      });
      analysis.stats.customHooks++;
      analysis.stats.totalHooks++;
    }

    // Find all hook calls (including custom hooks)
    while ((match = HOOK_PATTERNS.hookCall.exec(content)) !== null) {
      const hookName = match[1];
      // Skip if it's a definition we already found
      if (!analysis.customHooks.some(hook => hook.name === hookName)) {
        analysis.hookCalls.push({
          name: hookName,
          line: content.substring(0, match.index).split('\n').length,
          call: match[0]
        });
      }
    }

    // Detect rule violations
    // 1. Hooks in loops
    if (HOOK_PATTERNS.hookInLoop.test(content)) {
      analysis.violations.push({
        type: 'hook-in-loop',
        message: 'React Hook called inside a loop',
        line: content.split('\n').findIndex(line => HOOK_PATTERNS.hookInLoop.test(line)) + 1,
        code: content.split('\n').find(line => HOOK_PATTERNS.hookInLoop.test(line))
      });
      analysis.stats.ruleViolations++;
    }

    // 2. Hooks in conditionals
    if (HOOK_PATTERNS.hookInConditional.test(content)) {
      analysis.violations.push({
        type: 'hook-in-conditional',
        message: 'React Hook called inside a conditional',
        line: content.split('\n').findIndex(line => HOOK_PATTERNS.hookInConditional.test(line)) + 1,
        code: content.split('\n').find(line => HOOK_PATTERNS.hookInConditional.test(line))
      });
      analysis.stats.ruleViolations++;
    }

    // 3. Hooks outside of components
    if (HOOK_PATTERNS.hookOutsideComponent.test(content)) {
      analysis.violations.push({
        type: 'hook-outside-component',
        message: 'React Hook called outside of a component or custom hook',
        line: content.split('\n').findIndex(line => HOOK_PATTERNS.hookOutsideComponent.test(line)) + 1,
        code: content.split('\n').find(line => HOOK_PATTERNS.hookOutsideComponent.test(line))
      });
      analysis.stats.ruleViolations++;
    }

    // Analyze dependency chains
    // For each custom hook, find where it's used
    analysis.customHooks.forEach(customHook => {
      const hookName = customHook.name;
      const usages = analysis.hookCalls.filter(call => call.name === hookName);

      if (usages.length > 0) {
        analysis.dependencyChains.push({
          customHook: hookName,
          definedAt: customHook.line,
          usedIn: usages.map(usage => ({
            line: usage.line,
            component: filePath
          }))
        });
      }
    });

    // If this is a custom hook file, analyze its internal dependencies
    if (filePath.endsWith('Hook.ts') || filePath.endsWith('Hook.tsx') ||
        filePath.endsWith('Hook.js') || filePath.endsWith('Hook.jsx')) {
      analysis.isCustomHookFile = true;

      // Look for other hooks used inside this custom hook
      const internalHooks = builtInHooks.filter(hook =>
        content.includes(`${hook}(`)
      );

      analysis.internalDependencies = internalHooks;
    }

    return analysis;
  } catch (error) {
    return { error: `Failed to analyze hooks in ${filePath}: ${error.message}` };
  }
}

/**
 * Find all custom hook files in a directory
 * @param {string} dirPath - Directory path to search
 * @returns {Array} Array of custom hook file paths
 */
function findCustomHookFiles(dirPath) {
  const hookFiles = [];
  const extensions = ['.ts', '.tsx', '.js', '.jsx'];

  function searchDirectory(dir) {
    try {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          searchDirectory(fullPath);
        } else if (stat.isFile() && extensions.some(ext => item.endsWith(ext))) {
          // Check if filename contains 'Hook' and starts with 'use' or ends with 'Hook'
          const basename = path.basename(item, path.extname(item));
          if (
            basename.startsWith('use') ||
            basename.endsWith('Hook') ||
            (basename.toLowerCase().includes('hook') && basename.length > 4)
          ) {
            hookFiles.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`Could not read directory ${dir}: ${error.message}`);
    }
  }

  searchDirectory(dirPath);
  return hookFiles;
}

/**
 * Analyze hook usage across stories and components
 * @param {Object} options - Analysis options
 * @param {string} [options.projectDir] - Project directory
 * @param {string} [options.storyId] - Specific story ID to analyze
 * @param {string} [options.hookName] - Specific hook name to search for
 * @param {boolean} [options.analyzeChains=false] - Whether to analyze dependency chains
 * @returns {Object} Comprehensive hook analysis
 */
function analyzeHooks(options = {}) {
  const {
    projectDir = '.',
    storyId = null,
    hookName = null,
    analyzeChains = false
  } = options;

  const result = {
    projectDir,
    storyId,
    hookName,
    analysis: {
      hooks: [],
      customHooks: [],
      hookUsage: {},
      violations: [],
      statistics: {
        totalComponentsAnalyzed: 0,
        totalHooks: 0,
        builtinHooks: 0,
        customHooks: 0,
        ruleViolations: 0,
        storiesWithHooks: 0
      },
      dependencyChains: [],
      storyHookMap: {}
    }
  };

  // First, find all story files and component files
  const storyFiles = [];
  const componentFiles = [];
  const extensions = ['.js', '.jsx', '.ts', '.tsx'];

  // Search for story files (stories with .stories.* extension)
  const searchStoryFiles = (dir) => {
    try {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          searchStoryFiles(fullPath);
        } else if (stat.isFile() && extensions.some(ext => item.endsWith(ext))) {
          if (item.includes('.stories.') || item.includes('.story.')) {
            storyFiles.push(fullPath);
          } else {
            // Check if it's a component file
            const basename = path.basename(item, path.extname(item));
            if (!basename.includes('.stories') && !basename.includes('.story') &&
                (basename.startsWith('use') || basename.endsWith('Hook') || basename.toLowerCase().includes('hook'))) {
              componentFiles.push(fullPath);
            }
          }
        }
      }
    } catch (error) {
      console.warn(`Could not read directory ${dir}: ${error.message}`);
    }
  };

  // Search for component files (component files without story suffix)
  const searchComponentFiles = (dir) => {
    try {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          searchComponentFiles(fullPath);
        } else if (stat.isFile() && extensions.some(ext => item.endsWith(ext))) {
          const basename = path.basename(item, path.extname(item));
          if (!basename.includes('.stories') && !basename.includes('.story') &&
              !basename.startsWith('index') && !basename.endsWith('test') && !basename.endsWith('Tests')) {
            componentFiles.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`Could not read directory ${dir}: ${error.message}`);
    }
  };

  // Search for custom hook files
  const customHookFiles = findCustomHookFiles(projectDir);

  // Add custom hook files to component files
  componentFiles.push(...customHookFiles);

  // If we have a specific storyId, filter component files to only those referenced by the story
  if (storyId) {
    // Find story file matching the storyId
    const storyFile = storyFiles.find(file =>
      path.basename(file).includes(storyId.split('--')[0]) ||
      path.basename(file).includes(storyId)
    );

    if (storyFile) {
      // Parse story file to get component reference
      const content = fs.readFileSync(storyFile, 'utf8');
      const componentMatch = content.match(/component:\s*(\w+)/);
      if (componentMatch) {
        const componentName = componentMatch[1];
        // Find component file with matching name
        const componentFile = componentFiles.find(file =>
          path.basename(file, path.extname(file)) === componentName ||
          path.basename(file, path.extname(file)) === componentName.toLowerCase() ||
          path.basename(file, path.extname(file)) === componentName.toUpperCase()
        );

        if (componentFile) {
          componentFiles.length = 0; // Clear all component files
          componentFiles.push(componentFile);
        }
      }
    }
  }

  // Analyze all component files
  for (const file of componentFiles) {
    const analysis = analyzeComponentHooks(file);
    if (analysis.error) {
      result.analysis.violations.push({
        type: 'analysis-error',
        message: analysis.error,
        file: file
      });
      continue;
    }

    // Add hook analysis to results
    result.analysis.hooks.push(...analysis.hooks);
    result.analysis.customHooks.push(...analysis.customHooks);
    result.analysis.violations.push(...analysis.violations);

    // Update statistics
    result.analysis.statistics.totalComponentsAnalyzed++;
    result.analysis.statistics.totalHooks += analysis.stats.totalHooks;
    result.analysis.statistics.builtinHooks += analysis.stats.builtinHooks;
    result.analysis.statistics.customHooks += analysis.stats.customHooks;
    result.analysis.statistics.ruleViolations += analysis.stats.ruleViolations;

    // Track hook usage by component
    result.analysis.hookUsage[file] = {
      hooks: analysis.hooks,
      customHooks: analysis.customHooks,
      hookCalls: analysis.hookCalls,
      violations: analysis.violations,
      stats: analysis.stats
    };

    // Track component as having hooks
    if (analysis.hooks.length > 0 || analysis.customHooks.length > 0) {
      result.analysis.statistics.storiesWithHooks++;
    }

    // Build dependency chains if requested
    if (analyzeChains && analysis.dependencyChains.length > 0) {
      result.analysis.dependencyChains.push(...analysis.dependencyChains);
    }
  }

  // Group hooks by name for usage statistics
  const hookUsageMap = {};
  for (const hook of result.analysis.hooks) {
    if (!hookUsageMap[hook.name]) {
      hookUsageMap[hook.name] = { count: 0, files: [] };
    }
    hookUsageMap[hook.name].count++;
    hookUsageMap[hook.name].files.push(hook.filePath || 'unknown');
  }

  // Add custom hook usage
  for (const customHook of result.analysis.customHooks) {
    if (!hookUsageMap[customHook.name]) {
      hookUsageMap[customHook.name] = { count: 0, files: [] };
    }
    hookUsageMap[customHook.name].count++;
    hookUsageMap[customHook.name].files.push(customHook.filePath || 'unknown');
  }

  result.analysis.hookUsageMap = hookUsageMap;

  // Filter by specific hook name if provided
  if (hookName) {
    result.analysis.hooks = result.analysis.hooks.filter(hook => hook.name === hookName);
    result.analysis.customHooks = result.analysis.customHooks.filter(hook => hook.name === hookName);
    result.analysis.violations = result.analysis.violations.filter(violation =>
      violation.message.includes(hookName)
    );

    // Filter hook usage map
    result.analysis.hookUsageMap = {
      [hookName]: result.analysis.hookUsageMap[hookName]
    };

    // Filter dependency chains
    result.analysis.dependencyChains = result.analysis.dependencyChains.filter(chain =>
      chain.customHook === hookName
    );
  }

  // Map hooks to stories
  for (const storyFile of storyFiles) {
    const storyContent = fs.readFileSync(storyFile, 'utf8');
    const storyName = path.basename(storyFile, path.extname(storyFile)).replace('.stories', '');

    // Check if this story uses any of the hooks we found
    const hooksInStory = [];
    for (const hook of result.analysis.hooks) {
      // For now, just assume all hooks are used in stories if we can't map them directly
      // In a real implementation, we'd need to parse the story to find component references
      hooksInStory.push(hook.name);
    }

    // Also check for component references in the story file
    const componentMatch = storyContent.match(/component:\s*(\w+)/);
    if (componentMatch) {
      const componentName = componentMatch[1];
      // Find the component file and see what hooks it uses
      const componentFile = componentFiles.find(file =>
        path.basename(file, path.extname(file)) === componentName ||
        path.basename(file, path.extname(file)) === componentName.toLowerCase() ||
        path.basename(file, path.extname(file)) === componentName.toUpperCase()
      );

      if (componentFile) {
        const componentAnalysis = analyzeComponentHooks(componentFile);
        if (componentAnalysis.hooks.length > 0) {
          result.analysis.storyHookMap[storyName] = {
            component: componentName,
            hooks: componentAnalysis.hooks.map(h => h.name),
            customHooks: componentAnalysis.customHooks.map(h => h.name),
            violations: componentAnalysis.violations
          };
        }
      }
    }
  }

  return result;
}

module.exports = {
  analyzeComponentHooks,
  findCustomHookFiles,
  analyzeHooks,
  HOOK_PATTERNS
};
