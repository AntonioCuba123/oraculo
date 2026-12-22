#!/usr/bin/env node
// CLI:
//   prezzio <price> [tolerance] [options]
//   prezzio sweep <min> <max> [--step N] [--runs N] [options]
require('./style').install();
require('./cli/main').run();
