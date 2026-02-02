# Angular Migration Guide: From storybook-mcp-tools to storybook-mcp-api

## Migration Overview

If you're using Angular with `storybook-mcp-tools`, you need to migrate to the unified `storybook-mcp-api` package. The new package provides all the same functionality with improved performance and a unified server.

## Before: Using storybook-mcp-tools

### Installation
```bash
npm install --save-dev storybook-mcp-tools
```

### Package.json Scripts
```json
{
  "scripts": {
    "mcp": "npx storybook-mcp-tools",
    "build-storybook": "ng run <project-name>:build-storybook"
  }
}
```

### Storybook Configuration (.storybook/main.js)
```javascript
module.exports = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|ts|tsx)'],
  addons: [
    '@storybook/addon-essentials',
    '@storybook/addon-interactions',
  ],
  framework: '@storybook/angular',
  core: {
    builder: '@storybook/builder-webpack5',
  },
};
```

### Angular Configuration (angular.json)
```json
{
  "projects": {
    "your-project-name": {
      "architect": {
        "storybook": {
          "builder": "@storybook/angular:start-storybook",
          "options": {
            "port": 6010,
            "configDir": "./.storybook"
          }
        },
        "build-storybook": {
          "builder": "@storybook/angular:build-storybook",
          "options": {
            "outputDir": "./dist/storybook",
            "configDir": "./.storybook"
          }
        }
      }
    }
  }
}
```

### Component Example (src/app/button/button.component.ts)
```typescript
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.css']
})
export class ButtonComponent {
  @Input() primary = false;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';
  @Input() label = 'Button';
}
```

### Component Template (src/app/button/button.component.html)
```html
<button 
  class="btn"
  [class.btn-primary]="primary"
  [class.btn-small]="size === 'small'"
  [class.btn-medium]="size === 'medium'"
  [class.btn-large]="size === 'large'">
  {{ label }}
</button>
```

### Story Example (src/app/button/button.stories.ts)
```typescript
import { Meta, Story } from '@storybook/angular';
import { ButtonComponent } from './button.component';

export default {
  title: 'Example/Button',
  component: ButtonComponent,
  argTypes: {
    primary: { control: 'boolean' },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
    },
    label: { control: 'text' },
  },
} as Meta;

const Template: Story<ButtonComponent> = (args: ButtonComponent) => ({
  props: args,
  template: `<app-button [primary]="primary" [size]="size" [label]="label"></app-button>`,
});

export const Primary = Template.bind({});
Primary.args = {
  primary: true,
  label: 'Button',
};

export const Secondary = Template.bind({});
Secondary.args = {
  label: 'Button',
};

export const Large = Template.bind({});
Large.args = {
  size: 'large',
  label: 'Button',
};

export const Small = Template.bind({});
Small.args = {
  size: 'small',
  label: 'Button',
};
```

### Running the Server
```bash
npm run mcp
# This starts:
# - Storybook on port 6010
# - REST API on port 6006  
# - MCP server on port 8080
```

## After: Using storybook-mcp-api

### Installation
```bash
npm uninstall storybook-mcp-tools
npm install --save-dev storybook-mcp-api
```

### Package.json Scripts
```json
{
  "scripts": {
    "mcp": "npx storybook-mcp-api",
    "build-storybook": "ng run <project-name>:build-storybook"
  }
}
```

### Storybook Configuration (.storybook/main.js)
```javascript
// No changes needed! The same configuration works with storybook-mcp-api
module.exports = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|ts|tsx)'],
  addons: [
    '@storybook/addon-essentials',
    '@storybook/addon-interactions',
  ],
  framework: '@storybook/angular',
  core: {
    builder: '@storybook/builder-webpack5',
  },
};
```

### Angular Configuration (angular.json)
```json
// No changes needed! The same configuration works with storybook-mcp-api
{
  "projects": {
    "your-project-name": {
      "architect": {
        "storybook": {
          "builder": "@storybook/angular:start-storybook",
          "options": {
            "port": 6010,
            "configDir": "./.storybook"
          }
        },
        "build-storybook": {
          "builder": "@storybook/angular:build-storybook",
          "options": {
            "outputDir": "./dist/storybook",
            "configDir": "./.storybook"
          }
        }
      }
    }
  }
}
```

### Component Example (src/app/button/button.component.ts)
```typescript
// No changes needed! The same component works with storybook-mcp-api
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.css']
})
export class ButtonComponent {
  @Input() primary = false;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';
  @Input() label = 'Button';
}
```

### Component Template (src/app/button/button.component.html)
```html
<!-- No changes needed! The same template works with storybook-mcp-api -->
<button 
  class="btn"
  [class.btn-primary]="primary"
  [class.btn-small]="size === 'small'"
  [class.btn-medium]="size === 'medium'"
  [class.btn-large]="size === 'large'">
  {{ label }}
</button>
```

### Story Example (src/app/button/button.stories.ts)
```typescript
// No changes needed! The same story files work with storybook-mcp-api
import { Meta, Story } from '@storybook/angular';
import { ButtonComponent } from './button.component';

export default {
  title: 'Example/Button',
  component: ButtonComponent,
  argTypes: {
    primary: { control: 'boolean' },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
    },
    label: { control: 'text' },
  },
} as Meta;

const Template: Story<ButtonComponent> = (args: ButtonComponent) => ({
  props: args,
  template: `<app-button [primary]="primary" [size]="size" [label]="label"></app-button>`,
});

export const Primary = Template.bind({});
Primary.args = {
  primary: true,
  label: 'Button',
};

export const Secondary = Template.bind({});
Secondary.args = {
  label: 'Button',
};

export const Large = Template.bind({});
Large.args = {
  size: 'large',
  label: 'Button',
};

export const Small = Template.bind({});
Small.args = {
  size: 'small',
  label: 'Button',
};
```

### Running the Server
```bash
npm run mcp
# This starts:
# - Storybook on port 6010
# - Unified server on port 8080 with:
#   * MCP protocol endpoints
#   * REST API endpoints
#   * SSE and HTTP streaming support
```

## Key Differences

| Feature | storybook-mcp-tools | storybook-mcp-api |
|--------|---------------------|-------------------|
| Server Ports | 3 separate ports (6006, 6010, 8080) | Single unified port (8080) |
| REST API | Available on port 6006 | Available on port 8080 |
| MCP Protocol | Available on port 8080 | Available on port 8080 |
| Performance | Separate servers | Optimized single server |
| Maintenance | Deprecated | Actively maintained |
| SSE Support | Yes | Yes (improved) |
| HTTP Streaming | Yes | Yes (improved) |

## Migration Checklist

1. ✅ Uninstall `storybook-mcp-tools`: `npm uninstall storybook-mcp-tools`
2. ✅ Install `storybook-mcp-api`: `npm install --save-dev storybook-mcp-api`
3. ✅ Update package.json scripts to use `npx storybook-mcp-api`
4. ✅ No changes needed to your Storybook configuration or component stories
5. ✅ Test all functionality with `npm run mcp`
6. ✅ Update any CI/CD pipelines or documentation references

## Troubleshooting

If you encounter issues after migration:

1. **Port conflicts**: The new unified server runs on port 8080 by default. If this conflicts with another service, use the `--port` flag:
   ```bash
   npx storybook-mcp-api --port 8081
   ```

2. **Missing features**: All features from storybook-mcp-tools are preserved in storybook-mcp-api. If you're missing functionality, please file an issue on the [storybook-mcp-api GitHub repository](https://github.com/benamaraissam/storybook-mcp-api).

3. **Build issues**: Ensure you have the latest version of Storybook and Angular Storybook installed:
   ```bash
   npm install --save-dev @storybook/angular@latest
   npm install --save-dev @angular/core@latest
   ```

4. **CLI commands**: If you were using the Angular CLI's storybook commands, you can still use them for building Storybook:
   ```bash
   ng run your-project-name:build-storybook
   ```

The migration is straightforward since storybook-mcp-api is designed as a direct replacement with enhanced capabilities. Your existing code, configuration, and workflows will continue to work without modification.