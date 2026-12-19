/-
  Finite-branch accounting model for one capped print edition.

  A branch ID is an index below slots. An unused branch starts with zero
  allowance. Delegation moves units to that branch or adds to an existing
  balance. Printing consumes one unit and counts one issued print. Transfers
  between equal branch IDs and zero-quantity delegations are disallowed.

  Across every finite run, outstanding allowances plus issued prints equal
  the original cap. Authorization is a predicate on the old ledger and the
  exact action. The theorem is independent of who can authorize: it proves
  accounting, not signature security or equivalence to a deployed contract.
-/
namespace Strata.PressRights

structure Ledger where
  balance : Nat → Nat
  issued : Nat

inductive Action where
  | delegate (parent child quantity : Nat)
  | issue (branch : Nat)

def setAt (f : Nat → Nat) (index value : Nat) : Nat → Nat :=
  fun j => if j = index then value else f j

def outstanding : Nat → (Nat → Nat) → Nat
  | 0, _ => 0
  | n + 1, f => outstanding n f + f n

def accounted (slots : Nat) (s : Ledger) := outstanding slots s.balance + s.issued

def genesis (root cap : Nat) : Ledger := ⟨setAt (fun _ => 0) root cap, 0⟩

def delegate (s : Ledger) (parent child q : Nat) : Ledger :=
  { s with balance :=
      setAt (setAt s.balance parent (s.balance parent - q)) child (s.balance child + q) }

def issue (s : Ledger) (branch : Nat) : Ledger :=
  ⟨setAt s.balance branch (s.balance branch - 1), s.issued + 1⟩

abbrev Authorized := Ledger → Action → Prop

inductive Step (slots : Nat) (auth : Authorized) : Ledger → Ledger → Prop where
  | delegate (s : Ledger) (p c q : Nat)
      (parentValid : p < slots) (childValid : c < slots) (distinct : p ≠ c)
      (positive : 0 < q) (funds : q ≤ s.balance p) (approval : auth s (.delegate p c q)) :
      Step slots auth s (delegate s p c q)
  | issue (s : Ledger) (b : Nat) (valid : b < slots) (funds : 0 < s.balance b)
      (approval : auth s (.issue b)) : Step slots auth s (issue s b)

inductive Run (slots : Nat) (auth : Authorized) : Ledger → Ledger → Prop where
  | start (s : Ledger) : Run slots auth s s
  | next {a b c : Ledger} :
      Run slots auth a b → Step slots auth b c → Run slots auth a c

theorem delegate_balances (s : Ledger) (p c q : Nat) (distinct : p ≠ c) :
    (delegate s p c q).balance p = s.balance p - q ∧
    (delegate s p c q).balance c = s.balance c + q ∧
    (∀ j, j ≠ p → j ≠ c → (delegate s p c q).balance j = s.balance j) := by
  simp [delegate, setAt, distinct]
  intro j hp hc
  simp [hp, hc]

private theorem sum_agrees (n : Nat) (f g : Nat → Nat)
    (agree : ∀ j, j < n → f j = g j) : outstanding n f = outstanding n g := by
  induction n with
  | zero => rfl
  | succ n ih =>
    have prev := ih (fun j h => agree j (by omega))
    have last := agree n (by omega)
    simp only [outstanding, prev, last]

private theorem sum_set (n i v : Nat) (f : Nat → Nat) (valid : i < n) :
    outstanding n (setAt f i v) + f i = outstanding n f + v := by
  induction n with
  | zero => omega
  | succ n ih =>
    by_cases same : i = n
    · subst i
      have earlier : outstanding n (setAt f n v) = outstanding n f := by
        apply sum_agrees
        intro j h
        simp [setAt, Nat.ne_of_lt h]
      simp only [outstanding, earlier]
      have focus : setAt f n v n = v := by simp [setAt]
      omega
    · have prev := ih (by omega)
      have last : setAt f i v n = f n := by simp [setAt, Ne.symm same]
      simp only [outstanding, last]
      omega

theorem step_conserves {slots : Nat} {auth : Authorized} {a b : Ledger}
    (step : Step slots auth a b) : accounted slots b = accounted slots a := by
  cases step with
  | delegate p c q hp hc distinct positive funds approval =>
    let debit := setAt a.balance p (a.balance p - q)
    have parent := sum_set slots p (a.balance p - q) a.balance hp
    have child := sum_set slots c (a.balance c + q) debit hc
    have other : debit c = a.balance c := by simp [debit, setAt, Ne.symm distinct]
    change outstanding slots (setAt debit c (a.balance c + q)) + a.issued =
      outstanding slots a.balance + a.issued
    change outstanding slots debit + a.balance p =
      outstanding slots a.balance + (a.balance p - q) at parent
    omega
  | issue b hb funds approval =>
    have changeAtBranch := sum_set slots b (a.balance b - 1) a.balance hb
    change outstanding slots (setAt a.balance b (a.balance b - 1)) + (a.issued + 1) =
      outstanding slots a.balance + a.issued
    omega

theorem run_conserves {slots : Nat} {auth : Authorized} {a b : Ledger}
    (run : Run slots auth a b) : accounted slots b = accounted slots a := by
  induction run with
  | start => rfl
  | next earlier step ih => exact (step_conserves step).trans ih

private theorem empty_sum (n : Nat) : outstanding n (fun _ => 0) = 0 := by
  induction n with
  | zero => rfl
  | succ n ih => simpa only [outstanding, Nat.add_zero] using ih

theorem edition_conserved {slots root cap : Nat} {auth : Authorized} {final : Ledger}
    (valid : root < slots) (run : Run slots auth (genesis root cap) final) :
    outstanding slots final.balance + final.issued = cap := by
  have init := sum_set slots root cap (fun _ => 0) valid
  rw [empty_sum] at init
  calc
    _ = accounted slots (genesis root cap) := run_conserves run
    _ = cap := by simpa [accounted, genesis] using init

theorem issued_le_cap {slots root cap : Nat} {auth : Authorized} {final : Ledger}
    (valid : root < slots) (run : Run slots auth (genesis root cap) final) :
    final.issued ≤ cap := by
  have invariant := edition_conserved valid run
  omega

end Strata.PressRights
