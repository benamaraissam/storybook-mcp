# Vue Migration Guide: From storybook-mcp-tools to storybook-mcp-api

## Migration Overview

If you're using Vue with `storybook-mcp-tools`, you need to migrate to the unified `storybook-mcp-api` package. The new package provides all the same functionality with improved performance and a unified server.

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
    "build-storybook": "build-storybook"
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
  framework: '@storybook/vue3',
  core: {
    builder: '@storybook/builder-webpack5',
  },
};
```

### Component Example (src/components/Button/Button.vue)
```vue
<template>
  <button 
    class="btn"
    :class="{
      'btn-primary': primary,
      'btn-small': size === 'small',
      'btn-medium': size === 'medium',
      'btn-large': size === 'large'
    }">
    {{ label }}
  </button>
</template>

<script>
export default {
  name: 'Button',
  props: {
    primary: {
      type: Boolean,
      default: false
    },
    size: {
      type: String,
      default: 'medium',
      validator: value => ['small', 'medium', 'large'].includes(value)
    },
    label: {
      type: String,
      default: 'Button'
    }
  }
}
</script>

<style>
.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-small {
  font-size: 0.8rem;
  padding: 0.25rem 0.5rem;
}

.btn-medium {
  font-size: 1rem;
  padding: 0.5rem 1rem;
}

.btn-large {
  font-size: 1.2rem;
  padding: 0.75rem 1.5rem;
}
</style>
```

### Story Example (src/components/Button/Button.stories.js)
```javascript
import Button from './Button.vue';

export default {
  title: 'Example/Button',
  component: Button,
  argTypes: {
    primary: { control: 'boolean' },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
    },
    label: { control: 'text' },
  },
};

const Template = (args, { argTypes }) => ({
  components: { Button },
  props: Object.keys(argTypes),
  template: '<Button v-bind="$props" />',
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
    "build-storybook": "build-storybook"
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
  framework: '@storybook/vue3',
  core: {
    builder: '@storybook/builder-webpack5',
  },
};
```

### Component Example (src/components/Button/Button.vue)
```vue
<!-- No changes needed! The same component works with storybook-mcp-api -->
<template>
  <button 
    class="btn"
    :class="{
      'btn-primary': primary,
      'btn-small': size === 'small',
      'btn-medium': size === 'medium',
      'btn-large': size === 'large'
    }">
    {{ label }}
  </button>
</template>

<script>
export default {
  name: 'Button',
  props: {
    primary: {
      type: Boolean,
      default: false
    },
    size: {
      type: String,
      default: 'medium',
      validator: value => ['small', 'medium', 'large'].includes(value)
    },
    label: {
      type: String,
      default: 'Button'
    }
  }
}
</script>

<style>
.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-small {
  font-size: 0.8rem;
  padding: 0.25rem 0.5rem;
}

.btn-medium {
  font-size: 1rem;
  padding: 0.5rem 1rem;
}

.btn-large {
  font-size: 1.2rem;
  padding: 0.75rem 1.5rem;
}
</style>
```

### Story Example (src/components/Button/Button.stories.js)
```javascript
// No changes needed! The same story files work with storybook-mcp-api
import Button from './Button.vue';

export default {
  title: 'Example/Button',
  component: Button,
  argTypes: {
    primary: { control: 'boolean' },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
    },
    label: { control: 'text' },
  },
};

const Template = (args, { argTypes }) => ({
  components: { Button },
  props: Object.keys(argTypes),
  template: '<Button v-bind="$props" />',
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

3. **Build issues**: Ensure you have the latest version of Storybook and Vue Storybook installed:
   ```bash
   npm install --save-dev @storybook/vue3@latest
   npm install --save-dev vue@latest
   ```

4. **Component registration**: If you're using global component registration, ensure your components are properly registered in your Vue app. The migration doesn't affect component registration.

The migration is straightforward since storybook-mcp-api is designed as a direct replacement with enhanced capabilities. Your existing code, configuration, and workflows will continue to work without modification.