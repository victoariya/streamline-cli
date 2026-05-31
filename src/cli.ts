#!/usr/bin/env node

import { Command } from './core/command';
import { CommandRegistry } from './core/registry';
import { Parser } from './core/parser';
import { Executor } from './core/executor';

const registry = new CommandRegistry();
const parser = new Parser();
const executor = new Executor(registry, parser);

const mainCommand = new Command({
  name: 'streamline',
  description: 'Modern CLI framework for building interactive command line applications',
  category: 'main'
});

mainCommand.action(async (ctx) => {
  console.log('Streamline CLI v1.4.2');
  console.log('Use --help for available commands');
});

registry.register(mainCommand);

const args = process.argv.slice(2);
executor.execute(args).catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
