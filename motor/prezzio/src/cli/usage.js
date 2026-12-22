// The help text of `prezzio --help` in English. Keep docs/reference.md in sync (npm test checks it), and usage-es.js with the same options.
const USAGE = `Usage: prezzio <price> | prezzio <command> [options]

COMMANDS
  prezzio <price> [tolerance] [options]            Evaluate one price
  prezzio sweep <min> <max> [--step N] [--runs N]  Sweep a price range and mark the optimum
  prezzio check <price> --buyers N --total M       Does the simulation agree with what really happened?
  prezzio impact <price> --features "A,B"          Which feature would add (or lose) the most buyers?
  prezzio learn [min max] --observed "49:31/200"   Learn how much customers really pay from real results (Bayesian)
  prezzio experiment <min> <max>                   How many visitors does it take to find the best price by testing it?
  prezzio practice [n]                             Learn by doing: 8 guided lessons that run real commands
  prezzio help [command]                           Show this help, or only what one command uses

EXAMPLES
  prezzio 49
  prezzio 150 --wtp 100,300        # customers who would pay between $100 and $300
  prezzio 49 --cost 20             # with a $20 unit cost: shows expected profit
  prezzio sweep 20 100 --cost 20   # price curve and optimal price by revenue and by profit
  prezzio sweep 4 18 --cost 3 --wtp-grid "6,12;5,15;4,18"   # which price survives a wrong WTP assumption?
  prezzio practice                 # 8 guided lessons that run real commands

THE CUSTOMERS: WHAT THEY WOULD PAY
  --wtp MIN,MAX                      range of what your customers would pay (default 30,80)
  --wtp-file FILE.csv                observed WTP responses (one number per line, or a CSV column)
  --wtp-col NAME|N                   which CSV column holds the WTP (name or 1-based index)
  --smooth                           smooth the observed WTP distribution (helps with small samples)
  --distribution uniform|lognormal|segmented   shape of the WTP distribution (default: uniform)
  --wtp-grid "MIN,MAX;MIN,MAX;..."   (sweep) run the sweep under several WTP ranges and find the price that holds up
  --survey gabor-granger|van-westendorp   (with --wtp-file) the file is a pricing survey, not a list of WTP answers

YOUR BUSINESS
  --cost N                           unit cost: shows expected profit
  --fixed-cost N                     fixed launch/operating cost: adds break-even units
  --market-size N                    number of potential customers: adds expected buyers and net profit
  --churn R                          monthly share of customers lost (0-1): turns on the lifetime model (LTV, payback)
  --churn-slope K                    churn depends on the price: adds K to the monthly churn per +100% of price over --churn-ref-price (0.015 = 1.5 points; needs --churn)
  --churn-ref-price P                price at which --churn was observed (goes with --churn-slope)
  --horizon MONTHS                   months counted for the lifetime value (default 12; needs --churn)
  --discount R                       monthly discount rate for the lifetime value (default 0; needs --churn)
  --cac N                            acquisition cost per buyer: adds LTV/CAC and the payback period (needs --churn)

RUN AND OUTPUT
  --seed N                           seed (reproducible result)
  --runs N                           simulation runs: with N > 1 reports P10/P50/P90 (default: 1; sweep: 100)
  --agents N                         agents per simulated cohort (default: 30; more agents = steadier results, slower)
  --config FILE.json                 read options (market segments, seasons) from a JSON file; flags override it
  --format table|json|csv            output format (default: table)
  --json                             same as --format json
  --per-run                          sweep with --json: add each run's result per price (perRun), to compute probabilities across runs
  -q, --quiet                        hide the "Tip:" lines on stderr (errors and warnings still print)
  --lang es|en                       language of this help (default: your system's; also PREZZIO_LANG=es)

  --no-color                         plain text, no green (also: NO_COLOR=1; it is already plain when piped or with --format json/csv)
  --version                          print the version and exit

FEATURES
  --features "Feature A,Feature B"   features you offer (if omitted, only price is evaluated)
  --feature-weights "Feature A=3,Feature B=1"   how much each feature matters (default 1 each); coverage is weighted
  --must-have "Feature A,Feature B"   deal-breakers: whoever needs one you do not offer never buys (needs --features)
  --tolerance-pct N                  "maybe" band as a % over each customer's WTP (15 = they hesitate up to 15% above it); replaces [tolerance]
  --wtp-by-coverage                  value the product at WTP x coverage: covering half of what they need makes it worth half (needs --features)

COMPETITION
  --switching-cost N                 cost for someone who uses an alternative today to move to yours (adds to the price they face)
  --incumbent-share S                fraction (0-1) who use an alternative today (default 1 once --switching-cost is set)
  --incumbent-price N                what they stop paying for the alternative if they switch (lowers the price they face)
  --current-price N                  your price today: the rival reacts to your change from it (default rule: cuts)
  --rival-reaction R                 ignore | cuts[:K] | follow:K | match; several with ; compare them in sweep
  --rival-floor N                    the rival never prices below N (needs --incumbent-price)

FOR ONE COMMAND
  --buyers N --total M   (check) real result at <price>: N bought out of M who were offered it
  --observed "P:BUYERS/TOTAL,..."    (learn) real results: at price P, BUYERS of TOTAL people bought
  --prior-sd S                       (learn) how unsure you are about your WTP assumption: standard deviation of its log (default 0.5)
  --visitors N                       (experiment) people who see one price each (default 2000)
  --strategies a,b                   (experiment) thompson, epsilon-greedy, ab-test (default: all three)
  --epsilon E  --test-share S        (experiment) random share of epsilon-greedy (0.1); share of visitors in the A/B test phase (0.25)

MORE EXAMPLES
  prezzio 49 20
  prezzio 49 --features "Feature A,Feature B" --seed 42
  prezzio 49 --features "Feature A,Feature B" --must-have "Feature A" --feature-weights "Feature B=3"   # weigh the features
  prezzio sweep 5 15 --wtp-file survey.csv --cost 3   # use real survey answers instead of an assumed range
  prezzio 49 --runs 200 --cost 20 --seed 1            # P10/P50/P90 across 200 simulated cohorts
  prezzio 49 --cost 20 --fixed-cost 5000 --market-size 1000   # break-even units and net profit
  prezzio sweep 20 100 --cost 20 --format csv > sweep.csv
  prezzio 49 --distribution lognormal --wtp 20,100    # right-skewed WTP: --wtp is the 5th-95th percentile
  prezzio survey van-westendorp answers.csv         # classic price points from a Van Westendorp survey
  prezzio sweep 20 80 --wtp-file gg.csv --survey gabor-granger --cost 5   # simulate from a Gabor-Granger survey
  prezzio 29 --cost 6 --churn 0.05 --cac 80 --market-size 5000 --fixed-cost 20000   # subscription: LTV, payback, net profit over 12 months
  prezzio 49 --switching-cost 20 --incumbent-share 0.6   # 60% use an alternative and pay $20 to switch
  prezzio learn 30 100 --wtp 30,80 --observed "49:184/200,69:116/200" --cost 10   # what do real results say about demand and the best price?
  prezzio experiment 30 80 --wtp 30,80 --visitors 2000   # compare a bandit, epsilon-greedy and an A/B test at finding the best price
  prezzio impact 40 --features "Feature A,Feature B" --wtp 30,80   # rank every feature by the buyers it would add or remove
  prezzio sweep 20 100 --config market.json           # segments (price-sensitive, standard, premium) from a file
  prezzio --config examples/hotel-seasons.json        # best price in each season and the best single price for the year
  prezzio --config examples/software-rival.json       # the price that holds up whichever way a rival reacts

DOCUMENTATION
  Guides and reference  https://github.com/AntonioCuba123/prezzio#readme
  Report a problem      https://github.com/AntonioCuba123/prezzio/issues`;

const CONCISE = `Usage: prezzio <price> | prezzio <command> [options]

TRY
  prezzio 49 --wtp 30,80            # who buys at $49 if customers would pay $30 to $80?
  prezzio sweep 20 100 --cost 20    # which price earns the most?
  prezzio-credit 15 70              # which annual loan rate earns the most?
  prezzio practice                  # 8 guided lessons that run real commands

The WTP range and the costs are your assumptions: replace them with your own.

Commands: {commands}
Every option: prezzio --help      One command: prezzio help sweep
Docs: {docs}`;

const LABELS = { commands: 'COMMANDS', examples: 'EXAMPLES', more: 'MORE EXAMPLES', docs: 'DOCUMENTATION', usage: 'Usage:', options: 'OPTIONS FOR THIS COMMAND', every: 'Every option: prezzio --help' };

module.exports = { USAGE, CONCISE, LABELS };
