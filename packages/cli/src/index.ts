#!/usr/bin/env node
import {buildProgram} from './program';

buildProgram()
  .parseAsync()
  .catch(err => {
    // commander already printed usage errors
    if (err.code?.startsWith('commander.')) {
      process.exitCode = err.exitCode === 0 ? 0 : 2;
      return;
    }
    process.stderr.write(`Error: ${err.message}\n`);
    process.exitCode = 1;
  });
