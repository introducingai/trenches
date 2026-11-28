"""Measure blind votes on native-kit scenes, train a method-only predictor and test it out of sample."""
import argparse
from collections import Counter
from fractions import Fraction
import json
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / 'agents'))
from residency import commission
from taste import preference, features


def sample(mode, count, data=None, offset=0):
    command = ['node', HERE / 'ballot-scenes.mjs', ROOT, mode, str(count), str(offset)]
    run = subprocess.run(command, input=data, text=True, stdout=subprocess.PIPE, check=True)
    return (json.loads(line) for line in run.stdout.splitlines())


def ballot(room):
    entries = room['entries']
    medals = [[0, 0, 0] for entry in entries]
    for voter_index, voter in enumerate(entries):
        eligible = [i for i in range(len(entries)) if i != voter_index]
        def taste(index):
            return preference(voter['role'], entries[index]['scene'], room['prompt'], room['motif'])
        for medal, index in enumerate(sorted(eligible, key=taste, reverse=True)):
            medals[index][medal] += 1
    ranks = [(3 * gold + 2 * silver + bronze, gold, silver, bronze) for gold, silver, bronze in medals]
    top = max(ranks)
    winners = [i for i, rank in enumerate(ranks) if rank == top]
    predictors = []
    for entry in entries:
        scene = entry['scene']
        values, _ = features(scene, room['prompt'], room['motif'])
        old_values, _ = features(scene, room['prompt'], room['motif'], legacy=True)
        # The original feature-max claims used the v17 minimum legible type size and motif lexicon.
        values.update({f'v17_{key}': old_values[key] for key in ('intervention', 'sequence', 'inheritance', 'caption')})
        predictors.append(values)
    return ([entry['method'] for entry in entries], winners,
            any(gold == len(entries)-1 for gold, silver, bronze in medals), predictors)


def fit(training):
    """Average fractional wins per submitted print for each composition method."""
    starts, wins = Counter(), Counter()
    for methods, winners, _, predictors in training:
        starts.update(methods)
        for i in winners:
            wins[methods[i]] += Fraction(1, len(winners))
    return {method: wins[method] / n for method, n in starts.items()}


def metrics(batch, odds):
    hits = fractional = chance = split_chance = Fraction()
    unanimity = ties = 0
    methods_won = Counter()
    feature_hits, feature_chance = Counter(), Counter()
    for methods, winners, agreed, predictors in batch:
        for feature in predictors[0]:
            maximum = max(row[feature] for row in predictors)
            leaders = [i for i, row in enumerate(predictors) if row[feature] == maximum]
            feature_hits[feature] += Fraction(len(set(leaders).intersection(winners)), len(winners))
            feature_chance[feature] += Fraction(len(leaders), len(predictors))

        best_odds = max(odds.get(method, 0) for method in methods)
        choices = [i for i, method in enumerate(methods) if odds.get(method, 0) == best_odds]
        hit = Fraction(len(set(choices).intersection(winners)), len(choices))
        hits += hit
        fractional += hit / len(winners)
        chance += Fraction(len(winners), len(methods))
        split_chance += Fraction(1, len(methods))
        ties += len(winners) > 1
        unanimity += agreed
        for i in winners:
            methods_won[methods[i]] += Fraction(1, len(winners))
    n = len(batch)
    print('  Fractional method win shares:', ', '.join(
        f'{method} {float(wins/n):.1%}' for method, wins in sorted(methods_won.items())))
    print(f'  Method-only hit: {float(hits/n):.2%}; tie-aware random seat: {float(chance/n):.2%}; '
          f'absolute lift: {float((hits-chance)/n)*100:+.2f} pp')
    print(f'  Fractional winner credit: {float(fractional/n):.2%}; random seat: {float(split_chance/n):.2%}')
    print(f'  Split winners: {ties}/{n}; one print received gold from every eligible peer: '
          f'{unanimity}/{n} ({unanimity/n:.1%})')
    results = {
        'rooms': n,
        'method_win_shares': {m: float(w/n) for m,w in sorted(methods_won.items())},
        'unanimous_gold_rooms': unanimity,
        'tied_winner_rooms': ties,
        'method_predictor': {'hit': float(hits/n), 'chance': float(chance/n),
                             'fractional_win_credit': float(fractional/n), 'fractional_chance': float(split_chance/n)},
        'feature_max': {}
    }
    lifts = {}
    for feature, hits in feature_hits.items():
        chance = feature_chance[feature]
        lifts[feature] = float((hits-chance)/n)*100
        ratio = float(hits/chance)
        results['feature_max'][feature] = dict(hit=float(hits/n), chance=float(chance/n), times_chance=ratio)
        print(f'    {feature:17} max contains winner {float(hits/n):6.1%}; '
              f'within-room chance {float(chance/n):6.1%}; lift {lifts[feature]:+6.2f} pp ({ratio:.2f}×)')
    strongest = max(results['feature_max'], key=lambda k: results['feature_max'][k]['times_chance'])
    print(f'  Largest feature ratio: {strongest} {results["feature_max"][strongest]["times_chance"]:.2f}×')
    return results



def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rounds', type=int, default=400, help='number of rooms in EACH chronological split')
    parser.add_argument('--cohort-offset', type=int, default=2000,
                        help='first independent edition minus one; 1000 reproduces the first audit')
    parser.add_argument('--json', type=Path, help='also write the per-cohort measurements as JSON')
    args = parser.parse_args()
    if args.rounds < 1:
        parser.error('--rounds must be positive')
    if not 4 <= args.cohort_offset <= 3996 or args.cohort_offset % 4:
        parser.error('--cohort-offset must be a multiple of four in the range 4–3996')
    def cohort(count, offset):
        plans = [json.dumps({'plan': dict(commission(frame), catalogueVersion=1), 'motif': (frame.get('inherited') or {}).get('motif')})
                 for frame in sample('field', count, offset=offset)]
        return [ballot(room) for room in sample('scenes', count, '\n'.join(plans))]
    rooms = cohort(2 * args.rounds, 0)
    training, holdout = rooms[:args.rounds], rooms[args.rounds:]
    odds = fit(training)
    print('Four fixed editions / eight recurring briefs / rotating native mutations / three, two and one medal points.')
    print('Predict the seat with the highest training wins per submission for its method. '
          'Equally preferred seats split the prediction; any joint winner counts as a hit.')
    report = {}
    fresh_name = f'Independent fresh cohort, editions {args.cohort_offset+1}–{args.cohort_offset+4}'
    for name, batch in [('Training, editions 1–4',training), ('Exploratory next rooms, editions 1–4',holdout),
                        (fresh_name,cohort(args.rounds,args.cohort_offset))]:
        print(f'{name}, {len(batch)} rooms')
        report[name] = metrics(batch, odds)
    if args.json:
        args.json.write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main()
