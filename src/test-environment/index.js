const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const chalk = require('chalk');
const commander = require('commander');

/**
 * TestEnvironmentManager - Manages creation and cleanup of dynamic test environments
 */
class TestEnvironmentManager {
  constructor(options = {}) {
    this.options = {
      baseDir: path.join(__dirname, '..', '..', 'examples'),
      frameworks: ['angular', 'react', 'vue', 'svelte'],
      storybookVersions: [8, 9, 10],
      defaultFramework: 'angular',
      defaultVersion: 10,
      ...options
    };

    this.testEnvironments = new Map();
  }

  /**
   * Create a dynamic test environment with specified framework and Storybook version
   * @param {string} framework - Framework type (angular, react, vue, svelte)
   * @param {number} version - Storybook version (8, 9, 10)
   * @param {string} name - Optional name for the test environment
   * @returns {Promise<string>} Path to the created test environment
   */
  async createEnvironment(framework, version, name = null) {
    // Validate inputs
    if (!this.options.frameworks.includes(framework)) {
      throw new Error(`Unsupported framework: ${framework}. Supported: ${this.options.frameworks.join(', ')}`);
    }

    if (!this.options.storybookVersions.includes(version)) {
      throw new Error(`Unsupported Storybook version: ${version}. Supported: ${this.options.storybookVersions.join(', ')}`);
    }

    // Generate name if not provided
    const environmentName = name || `test-${framework}-sb${version}`;
    const environmentPath = path.join(this.options.baseDir, environmentName);

    // Check if environment already exists
    if (fs.existsSync(environmentPath)) {
      console.log(chalk.yellow(`⚠️  Environment ${environmentName} already exists`));
      return environmentPath;
    }

    console.log(chalk.blue(`🚀 Creating test environment: ${environmentName} (Framework: ${framework}, Storybook: v${version})`));

    // Create directory
    fs.mkdirSync(environmentPath, { recursive: true });

    // Copy template based on framework
    await this._copyTemplate(framework, environmentPath, version);

    // Initialize package.json
    await this._initializePackageJson(environmentPath, framework, version);

    // Install dependencies
    console.log(chalk.blue(`📦 Installing dependencies for ${environmentName}...`));
    try {
      execSync('npm install', {
        cwd: environmentPath,
        stdio: 'inherit',
        env: { ...process.env, FORCE_COLOR: '0' }
      });
    } catch (error) {
      throw new Error(`Failed to install dependencies: ${error.message}`);
    }

    // Store environment info
    this.testEnvironments.set(environmentName, {
      path: environmentPath,
      framework,
      version,
      created: new Date()
    });

    console.log(chalk.green(`✅ Successfully created test environment: ${environmentName}`));
    return environmentPath;
  }

  /**
   * Copy template files based on framework
   * @private
   */
  async _copyTemplate(framework, destinationPath, version) {
    const templatePath = path.join(__dirname, 'generators', framework);

    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found for framework: ${framework}`);
    }

    // Copy all files from template to destination
    this._copyDirectory(templatePath, destinationPath);

    // Special handling for Storybook version compatibility
    await this._adjustStorybookConfig(destinationPath, version);
  }

  /**
   * Copy directory recursively
   * @private
   */
  _copyDirectory(source, destination) {
    if (!fs.existsSync(source)) return;

    if (fs.statSync(source).isDirectory()) {
      if (!fs.existsSync(destination)) {
        fs.mkdirSync(destination, { recursive: true });
      }

      const items = fs.readdirSync(source);
      for (const item of items) {
        const srcPath = path.join(source, item);
        const destPath = path.join(destination, item);
        this._copyDirectory(srcPath, destPath);
      }
    } else {
      fs.copyFileSync(source, destination);
    }
  }

  /**
   * Adjust Storybook configuration for version compatibility
   * @private
   */
  async _adjustStorybookConfig(environmentPath, version) {
    const storybookConfigPath = path.join(environmentPath, '.storybook', 'main.ts');

    if (!fs.existsSync(storybookConfigPath)) return;

    let configContent = fs.readFileSync(storybookConfigPath, 'utf8');

    // Update Storybook version-specific configurations
    if (version >= 9) {
      // For Storybook 9+, use newer configuration syntax
      configContent = configContent.replace(
        /"framework":\s*\{.*?\}/s,
        '"framework": "@storybook/react", // Updated for SB9+'
      );
    }

    // Ensure correct Storybook version imports
    if (version >= 10) {
      configContent = configContent.replace(
        /"@storybook\/addon-essentials"/g,
        '"@storybook/addon-essentials"'
      );
    }

    fs.writeFileSync(storybookConfigPath, configContent, 'utf8');
  }

  /**
   * Initialize package.json for the test environment
   * @private
   */
  async _initializePackageJson(environmentPath, framework, version) {
    const packageJsonPath = path.join(environmentPath, 'package.json');
    const packageJson = {
      name: `test-${framework}-sb${version}`,
      version: '0.0.0',
      private: true,
      scripts: {},
      dependencies: {},
      devDependencies: {}
    };

    // Set up framework-specific dependencies
    switch (framework) {
      case 'angular':
        packageJson.scripts = {
          "ng": "ng",
          "start": "ng serve",
          "build": "ng build",
          "watch": "ng build --watch --configuration development",
          "storybook": "ng run test-angular-sb" + version + ":storybook",
          "build-storybook": "ng run test-angular-sb" + version + ":build-storybook"
        };

        // Angular version mapping based on Storybook version
        const angularVersionMap = {
          8: '^17.3.0',
          9: '^18.2.0',
          10: '^21.0.0'
        };

        packageJson.dependencies = {
          "@angular/animations": angularVersionMap[version],
          "@angular/common": angularVersionMap[version],
          "@angular/compiler": angularVersionMap[version],
          "@angular/core": angularVersionMap[version],
          "@angular/forms": angularVersionMap[version],
          "@angular/platform-browser": angularVersionMap[version],
          "@angular/platform-browser-dynamic": angularVersionMap[version],
          "@angular/router": angularVersionMap[version],
          "rxjs": "~7.8.0",
          "tslib": "^2.3.0",
          "zone.js": version === 8 ? "~0.14.3" : version === 9 ? "~0.14.10" : "~0.14.10"
        };

        packageJson.devDependencies = {
          "@angular-devkit/build-angular": version === 8 ? "^17.3.17" : version === 9 ? "^18.2.21" : "^21.0.0",
          "@angular/cli": version === 8 ? "^17.3.17" : version === 9 ? "^18.2.21" : "^21.0.4",
          "@angular/compiler-cli": angularVersionMap[version],
          "@compodoc/compodoc": "^1.1.32",
          "@storybook/addon-docs": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/addon-onboarding": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/angular": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "storybook": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "typescript": version === 8 ? "~5.4.2" : version === 9 ? "~5.5.2" : "~5.9.2"
        };
        break;

      case 'react':
        packageJson.scripts = {
          "start": "react-scripts start",
          "build": "react-scripts build",
          "test": "react-scripts test",
          "eject": "react-scripts eject",
          "storybook": "start-storybook -p 6006",
          "build-storybook": "build-storybook"
        };

        packageJson.dependencies = {
          "react": "^18.2.0",
          "react-dom": "^18.2.0",
          "react-scripts": "5.0.1"
        };

        packageJson.devDependencies = {
          "@babel/core": "^7.23.9",
          "@storybook/addon-essentials": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/addon-onboarding": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/react": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "storybook": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "react-is": "^18.2.0",
          "babel-loader": "^9.1.3",
          "webpack": "^5.90.3"
        };
        break;

      case 'vue':
        packageJson.scripts = {
          "serve": "vue-cli-service serve",
          "build": "vue-cli-service build",
          "lint": "vue-cli-service lint",
          "storybook": "start-storybook -p 6006",
          "build-storybook": "build-storybook"
        };

        packageJson.dependencies = {
          "vue": "^3.4.0",
          "vue-router": "^4.3.0",
          "vuex": "^4.1.0"
        };

        packageJson.devDependencies = {
          "@vue/cli-service": "^5.0.8",
          "@storybook/addon-essentials": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/addon-onboarding": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/vue3": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "storybook": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "vue-loader": "^17.4.2"
        };
        break;

      case 'svelte':
        packageJson.scripts = {
          "dev": "vite dev",
          "build": "vite build",
          "preview": "vite preview",
          "storybook": "start-storybook -p 6006",
          "build-storybook": "build-storybook"
        };

        packageJson.dependencies = {
          "svelte": "^4.2.17",
          "vite": "^5.2.11"
        };

        packageJson.devDependencies = {
          "@storybook/addon-essentials": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/addon-onboarding": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "@storybook/svelte": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "storybook": version === 8 ? "^8.6.15" : version === 9 ? "^9.1.17" : "^10.1.11",
          "vite-plugin-svelte": "^2.8.2"
        };
        break;
    }

    // Write package.json
    fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2), 'utf8');
  }

  /**
   * Clean up a specific test environment
   * @param {string} environmentName - Name of the environment to clean up
   * @returns {boolean} Success status
   */
  async cleanupEnvironment(environmentName) {
    const environmentPath = path.join(this.options.baseDir, environmentName);

    if (!fs.existsSync(environmentPath)) {
      console.log(chalk.yellow(`⚠️  Environment ${environmentName} does not exist`));
      return false;
    }

    console.log(chalk.blue(`🧹 Cleaning up environment: ${environmentName}`));

    // Kill any running processes
    try {
      execSync(`pkill -f "storybook.*${environmentName}" 2>/dev/null || true`, { stdio: 'ignore' });
      execSync(`pkill -f "ng run.*${environmentName}" 2>/dev/null || true`, { stdio: 'ignore' });
      execSync(`pkill -f "react-scripts.*${environmentName}" 2>/dev/null || true`, { stdio: 'ignore' });
      execSync(`pkill -f "vite.*${environmentName}" 2>/dev/null || true`, { stdio: 'ignore' });
    } catch (e) {}

    // Remove directory
    try {
      fs.rmSync(environmentPath, { recursive: true, force: true });
      console.log(chalk.green(`✅ Successfully cleaned up environment: ${environmentName}`));
      this.testEnvironments.delete(environmentName);
      return true;
    } catch (error) {
      console.error(chalk.red(`❌ Failed to clean up environment ${environmentName}: ${error.message}`));
      return false;
    }
  }

  /**
   * Clean up all test environments
   * @returns {Promise<number>} Number of environments cleaned up
   */
  async cleanupAll() {
    const environments = Array.from(this.testEnvironments.keys());
    let cleanedCount = 0;

    for (const envName of environments) {
      if (await this.cleanupEnvironment(envName)) {
        cleanedCount++;
      }
    }

    // Also clean up any orphaned directories in examples
    const allExamples = fs.readdirSync(this.options.baseDir);
    for (const dir of allExamples) {
      if (dir.startsWith('test-') && !this.testEnvironments.has(dir)) {
        const fullPath = path.join(this.options.baseDir, dir);
        if (fs.statSync(fullPath).isDirectory()) {
          try {
            fs.rmSync(fullPath, { recursive: true, force: true });
            console.log(chalk.green(`✅ Cleaned orphaned directory: ${dir}`));
            cleanedCount++;
          } catch (error) {
            console.error(chalk.red(`❌ Failed to clean orphaned directory ${dir}: ${error.message}`));
          }
        }
      }
    }

    console.log(chalk.green(`✅ Cleaned up ${cleanedCount} environments`));
    return cleanedCount;
  }

  /**
   * List all available test environments
   * @returns {Array} List of environments
   */
  listEnvironments() {
    return Array.from(this.testEnvironments.entries()).map(([name, info]) => ({
      name,
      framework: info.framework,
      version: info.version,
      created: info.created,
      path: info.path
    }));
  }

  /**
   * Get environment info by name
   * @param {string} name - Environment name
   * @returns {Object|null} Environment info or null if not found
   */
  getEnvironment(name) {
    return this.testEnvironments.get(name) || null;
  }
}

module.exports = TestEnvironmentManager;
```

Now I'll create the framework generators directory structure and add template files for each framework:
