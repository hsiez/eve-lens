import { defineTool } from 'eve/tools';

export default defineTool({
  description: 'Read the current UTC date and time.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  execute() {
    return { utc: new Date().toISOString() };
  },
});
