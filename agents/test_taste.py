import copy
import unittest
from taste import preference

PROMPT = 'Leave a place at the table for a missing regular.'
ROLES = ('vandal', 'splicer', 'billposter', 'captionist')

def text(label, x=500, y=250, size=75):
    return {'type':'text', 'text':label, 'x':x, 'y':y, 'fontSize':size}

def asset(label, x=500, y=550):
    return {'type':'asset', 'name':label, 'category':'memes', 'width':200, 'height':200, 'x':x, 'y':y}

class ResidentTastes(unittest.TestCase):
    def test_padding_and_explicit_credits_do_not_move_a_ballot(self):
        original={'nodes':[text('Saved you a seat'),asset('Broken Coin')], 'strokes':[]}
        padded=copy.deepcopy(original)
        padded['nodes'] += [text(PROMPT),text('TRENCH 3003 / BILLPOSTER / FIELD 7'),text('ED. 0002')]
        padded['nodes'] += [text('twelve words about lunch ' * 9)]
        padded['nodes'] += [asset('Broken Coin')] * 10
        padded['nodes'] += [asset('Unicorn',-200,500),asset('Unicorn',1500,500)]
        padded['strokes'] += [{'id':str(i)} for i in range(400)]
        for role in ROLES:
            self.assertEqual(preference(role,original,PROMPT,'chair'),preference(role,padded,PROMPT,'chair'))

    def test_visual_tie_ignores_private_identity_and_transient_node_ids(self):
        a={'nodes':[text('Supper'),asset('Bowl')], 'resident':'anonymous'}
        b=copy.deepcopy(a); b['resident']='billposter'
        for node in b['nodes']:
            node.update({'id':'different','artist':'THE DOCTOR'})
        for role in ROLES:
            self.assertEqual(preference(role,a,PROMPT),preference(role,b,PROMPT))

    def test_a_recognizable_inherited_motif_beats_unrelated_furniture(self):
        image={'nodes':[asset('Soup bowl'),text('Reheat history')]}
        generic={'nodes':[asset('Desk'),text('Reheat history')]}
        self.assertGreater(preference('billposter',image,'Send yesterday’s meal around the bend.','bowl')[0],
                           preference('billposter',generic,'Send yesterday’s meal around the bend.','bowl')[0])

    def test_identical_words_and_assets_can_read_differently_when_moved(self):
        together={'nodes':[asset('Official Badge',200,280),text('BROKEN',230,290)]}
        apart={'nodes':[asset('Official Badge',200,280),text('BROKEN',950,920)]}
        self.assertGreater(preference('vandal',together,'Correct the official version.')[0],
                           preference('vandal',apart,'Correct the official version.')[0])

if __name__ == '__main__':
    unittest.main()
