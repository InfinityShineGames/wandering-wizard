//! 데이터의 식 — 글자 식을 한 번 파싱한 트리로 두고, 이름 붙은 값으로 계산한다.
//!
//! JS `engine/0-base/expr.js`와 같은 문법 · 같은 값이다(동등성은 `tests/expr_cases.rs`가 JS로 뽑은 기대값과 비교한다).
//!
//! - 수: `12` · `0.25` · `.5` · `5.`   글자: `'fire'` `"fire"`(이스케이프 없음)   이름: `lv` · `day` …
//! - 연산(우선순위 낮은 것부터, 모두 왼쪽부터 묶음): `||` · `&&` · `== !=` · `< <= > >=` · `+ -` · `* / %` · 단항 `- !`
//! - 함수: `min(a,…)` `max(a,…)` `floor(x)` `ceil(x)` `round(x)` `abs(x)` `pow(a,b)` `if(c,a,b)`
//! - 참거짓은 수: 참 1, 거짓 0. 0이 아닌 수(NaN 포함)와 빈 글자가 아닌 글자가 참. `round`는 `floor(x+0.5)`.
//! - `&&` · `||` · `if`는 짧게 끊는다(계산하지 않은 쪽의 없는 이름은 오류가 아니다).
//! - 모르는 함수 · 인수 수 틀림은 파싱 오류, 없는 이름은 계산 오류.
//!
//! JS와 다른 점(JS의 암묵 변환을 따라 하지 않는다):
//! - 수와 글자를 섞은 산술 · 대소 비교와 글자의 `- * / %` · 단항 `-` · 수 함수는 계산 오류([`EvalError::Type`]).
//!   JS는 `'a'+1`을 `"a1"`로, `'3'*2`를 6으로 바꾼다. 글자끼리의 `+`(이어 붙임)과 `== !=`(섞이면 다름)는 JS와 같다.
//! - 괄호 · 쉼표 자리에 글자 토큰 `')'`가 오면 파싱 오류(JS는 글자 토큰의 내용만 보고 괄호로 받는다).
//! - `toString` 같은 이름은 그냥 이름이다(JS는 객체의 원형에서 함수를 찾아 낸다).

use std::collections::BTreeMap;
use std::fmt;

/// 식의 값 — 수 또는 글자.
#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    /// 수(참거짓도 1/0의 수).
    Num(f64),
    /// 글자.
    Str(String),
}

impl Value {
    /// 참인가 — 0이 아닌 수(NaN 포함), 빈 글자가 아닌 글자.
    pub fn truth(&self) -> bool {
        match self {
            Value::Num(v) => *v != 0.0,
            Value::Str(s) => !s.is_empty(),
        }
    }

    /// 수이면 그 수.
    pub fn as_num(&self) -> Option<f64> {
        match self {
            Value::Num(v) => Some(*v),
            Value::Str(_) => None,
        }
    }

    /// 글자이면 그 글자.
    pub fn as_str(&self) -> Option<&str> {
        match self {
            Value::Num(_) => None,
            Value::Str(s) => Some(s),
        }
    }
}

impl From<f64> for Value {
    fn from(v: f64) -> Self {
        Value::Num(v)
    }
}

impl From<bool> for Value {
    /// 참거짓은 1/0(JS의 `evaluate`가 boolean 값을 받을 때와 같게).
    fn from(v: bool) -> Self {
        Value::Num(if v { 1.0 } else { 0.0 })
    }
}

impl From<&str> for Value {
    fn from(v: &str) -> Self {
        Value::Str(v.to_string())
    }
}

/// 식이 이름으로 값을 읽는 곳.
pub trait Env {
    /// 이름의 값. 없으면 `None`(계산 오류가 된다).
    fn get(&self, name: &str) -> Option<&Value>;
}

impl<S: AsRef<str>> Env for [(S, Value)] {
    fn get(&self, name: &str) -> Option<&Value> {
        self.iter().find(|(n, _)| n.as_ref() == name).map(|(_, v)| v)
    }
}

impl<S: AsRef<str>, const N: usize> Env for [(S, Value); N] {
    fn get(&self, name: &str) -> Option<&Value> {
        Env::get(self.as_slice(), name)
    }
}

impl<S: AsRef<str>> Env for Vec<(S, Value)> {
    fn get(&self, name: &str) -> Option<&Value> {
        Env::get(self.as_slice(), name)
    }
}

impl Env for BTreeMap<String, Value> {
    fn get(&self, name: &str) -> Option<&Value> {
        BTreeMap::get(self, name)
    }
}

/// 식의 함수.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Func {
    /// 가장 작은 값(인수 1~99개).
    Min,
    /// 가장 큰 값(인수 1~99개).
    Max,
    /// 내림.
    Floor,
    /// 올림.
    Ceil,
    /// `floor(x + 0.5)`.
    Round,
    /// 절댓값.
    Abs,
    /// 거듭제곱(JS `Math.pow`).
    Pow,
    /// `if(c, a, b)` — c가 참이면 a, 아니면 b(쓰지 않는 쪽은 계산하지 않음).
    If,
}

impl Func {
    /// 이름 → 함수.
    pub fn by_name(name: &str) -> Option<Func> {
        Some(match name {
            "min" => Func::Min,
            "max" => Func::Max,
            "floor" => Func::Floor,
            "ceil" => Func::Ceil,
            "round" => Func::Round,
            "abs" => Func::Abs,
            "pow" => Func::Pow,
            "if" => Func::If,
            _ => return None,
        })
    }

    /// 식에 쓰는 이름.
    pub fn name(self) -> &'static str {
        match self {
            Func::Min => "min",
            Func::Max => "max",
            Func::Floor => "floor",
            Func::Ceil => "ceil",
            Func::Round => "round",
            Func::Abs => "abs",
            Func::Pow => "pow",
            Func::If => "if",
        }
    }

    /// 인수 수의 (최소, 최대) — JS의 `ARITY`와 같다.
    pub fn arity(self) -> (usize, usize) {
        match self {
            Func::Min | Func::Max => (1, 99),
            Func::Pow => (2, 2),
            Func::If => (3, 3),
            Func::Floor | Func::Ceil | Func::Round | Func::Abs => (1, 1),
        }
    }
}

/// 단항 연산.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum UnOp {
    /// `-` 부호 바꿈.
    Neg,
    /// `!` 참거짓 뒤집기.
    Not,
}

/// 이항 연산.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BinOp {
    /// `||`
    Or,
    /// `&&`
    And,
    /// `==`
    Eq,
    /// `!=`
    Ne,
    /// `<`
    Lt,
    /// `<=`
    Le,
    /// `>`
    Gt,
    /// `>=`
    Ge,
    /// `+`
    Add,
    /// `-`
    Sub,
    /// `*`
    Mul,
    /// `/`
    Div,
    /// `%`(JS 나머지 — 나뉘는 수의 부호를 따른다)
    Rem,
}

impl BinOp {
    /// 연산자 글자 → 연산.
    fn by_op(op: &str) -> Option<BinOp> {
        Some(match op {
            "||" => BinOp::Or,
            "&&" => BinOp::And,
            "==" => BinOp::Eq,
            "!=" => BinOp::Ne,
            "<" => BinOp::Lt,
            "<=" => BinOp::Le,
            ">" => BinOp::Gt,
            ">=" => BinOp::Ge,
            "+" => BinOp::Add,
            "-" => BinOp::Sub,
            "*" => BinOp::Mul,
            "/" => BinOp::Div,
            "%" => BinOp::Rem,
            _ => return None,
        })
    }

    /// 연산자 글자.
    pub fn op(self) -> &'static str {
        match self {
            BinOp::Or => "||",
            BinOp::And => "&&",
            BinOp::Eq => "==",
            BinOp::Ne => "!=",
            BinOp::Lt => "<",
            BinOp::Le => "<=",
            BinOp::Gt => ">",
            BinOp::Ge => ">=",
            BinOp::Add => "+",
            BinOp::Sub => "-",
            BinOp::Mul => "*",
            BinOp::Div => "/",
            BinOp::Rem => "%",
        }
    }
}

/// 파싱한 트리의 마디.
#[derive(Debug, Clone, PartialEq)]
pub enum Node {
    /// 수.
    Num(f64),
    /// 글자.
    Str(String),
    /// 이름(계산할 때 값을 읽는다).
    Var(String),
    /// 단항 연산.
    Un(UnOp, Box<Node>),
    /// 이항 연산.
    Bin(BinOp, Box<Node>, Box<Node>),
    /// 함수 부름.
    Call(Func, Vec<Node>),
}

/// 파싱 오류 — 까닭(JS의 Error 글과 같은 뜻).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParseError(pub String);

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for ParseError {}

/// 계산 오류.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EvalError {
    /// 식이 읽는 이름이 값에 없음.
    Missing(String),
    /// 수와 글자를 섞음 · 글자에 수 연산(JS는 암묵 변환하는 자리).
    Type(String),
}

impl fmt::Display for EvalError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            EvalError::Missing(n) => write!(f, "식이 읽는 값이 없음: {n}"),
            EvalError::Type(why) => write!(f, "수와 글자가 맞지 않음: {why}"),
        }
    }
}

impl std::error::Error for EvalError {}

/// 파싱한 식 — 원래 글자, 트리, 트리가 읽는 이름들.
#[derive(Debug, Clone, PartialEq)]
pub struct Expr {
    /// 원래 글자.
    src: String,
    /// 파싱한 트리.
    tree: Node,
    /// 트리가 읽는 이름들(처음 나온 차례, 겹침 없음 — JS의 `names` Set 차례와 같다).
    names: Vec<String>,
}

impl Expr {
    /// 글자 식 → 식. 틀리면 [`ParseError`].
    pub fn parse(src: &str) -> Result<Expr, ParseError> {
        let tree = parse_tree(src)?;
        Ok(Expr::from_tree(src.to_string(), tree))
    }

    /// 수 하나(JS `parse(12)` — 데이터에 식 대신 수가 적힌 경우).
    pub fn num(v: f64) -> Expr {
        Expr::from_tree(format!("{v}"), Node::Num(v))
    }

    /// 트리에서 이름 목록을 모아 만든다.
    fn from_tree(src: String, tree: Node) -> Expr {
        let mut names = Vec::new();
        collect_names(&tree, &mut names);
        Expr { src, tree, names }
    }

    /// 원래 글자.
    pub fn src(&self) -> &str {
        &self.src
    }

    /// 파싱한 트리.
    pub fn tree(&self) -> &Node {
        &self.tree
    }

    /// 트리가 읽는 이름들(처음 나온 차례).
    pub fn names(&self) -> &[String] {
        &self.names
    }

    /// 값 `env`로 계산한다.
    pub fn eval<E: Env + ?Sized>(&self, env: &E) -> Result<Value, EvalError> {
        eval_node(&self.tree, env)
    }

    /// 계산해서 수를 얻는다. 글자가 나오면 [`EvalError::Type`].
    pub fn eval_num<E: Env + ?Sized>(&self, env: &E) -> Result<f64, EvalError> {
        match self.eval(env)? {
            Value::Num(v) => Ok(v),
            Value::Str(s) => Err(EvalError::Type(format!("식 '{}'이 수 대신 글자 '{s}'를 냄", self.src))),
        }
    }
}

/// 트리가 읽는 이름을 처음 나온 차례로 모은다(JS `names`와 같은 순회 차례).
fn collect_names(n: &Node, out: &mut Vec<String>) {
    match n {
        Node::Var(name) => {
            if !out.iter().any(|x| x == name) {
                out.push(name.clone());
            }
        }
        Node::Bin(_, l, r) => {
            collect_names(l, out);
            collect_names(r, out);
        }
        Node::Un(_, e) => collect_names(e, out),
        Node::Call(_, args) => args.iter().for_each(|a| collect_names(a, out)),
        Node::Num(_) | Node::Str(_) => {}
    }
}

/// 낱말.
#[derive(Debug, Clone, PartialEq)]
enum Tok {
    /// 수.
    Num(f64),
    /// 이름.
    Id(String),
    /// 글자.
    Str(String),
    /// 연산자 · 괄호 · 쉼표.
    Op(&'static str),
}

impl Tok {
    /// 오류 글에 쓰는 모양(JS의 `tk.v`).
    fn show(&self) -> String {
        match self {
            Tok::Num(v) => format!("{v}"),
            Tok::Id(s) | Tok::Str(s) => s.clone(),
            Tok::Op(o) => (*o).to_string(),
        }
    }
}

/// 두 글자 연산자.
const TWO: [&str; 6] = ["||", "&&", "==", "!=", "<=", ">="];
/// 한 글자 연산자 · 괄호 · 쉼표.
const ONE: [&str; 11] = ["+", "-", "*", "/", "%", "<", ">", "!", "(", ")", ","];

/// 글자 → 낱말 목록(JS `tokenize`와 같은 규칙).
fn tokenize(src: &str) -> Result<Vec<Tok>, ParseError> {
    let cs: Vec<char> = src.chars().collect();
    let mut out = Vec::new();
    let mut i = 0;
    while i < cs.len() {
        let c = cs[i];
        if c == ' ' || c == '\t' || c == '\n' {
            i += 1;
            continue;
        }
        if c.is_ascii_digit() || c == '.' {
            let mut j = i;
            while j < cs.len() && (cs[j].is_ascii_digit() || cs[j] == '.') {
                j += 1;
            }
            let s: String = cs[i..j].iter().collect();
            let v: f64 = s.parse().map_err(|_| ParseError(format!("수가 아님: {s}")))?;
            out.push(Tok::Num(v));
            i = j;
            continue;
        }
        if c.is_ascii_alphabetic() || c == '_' {
            let mut j = i;
            while j < cs.len() && (cs[j].is_ascii_alphanumeric() || cs[j] == '_') {
                j += 1;
            }
            out.push(Tok::Id(cs[i..j].iter().collect()));
            i = j;
            continue;
        }
        if c == '\'' || c == '"' {
            let Some(len) = cs[i + 1..].iter().position(|&x| x == c) else {
                return Err(ParseError("글자가 닫히지 않음".into()));
            };
            let j = i + 1 + len;
            out.push(Tok::Str(cs[i + 1..j].iter().collect()));
            i = j + 1;
            continue;
        }
        if i + 1 < cs.len() {
            let two: String = cs[i..i + 2].iter().collect();
            if let Some(op) = TWO.iter().find(|&&o| o == two) {
                out.push(Tok::Op(op));
                i += 2;
                continue;
            }
        }
        if let Some(op) = ONE.iter().find(|&&o| o.starts_with(c) && o.len() == c.len_utf8()) {
            out.push(Tok::Op(op));
            i += 1;
            continue;
        }
        return Err(ParseError(format!("모르는 글자: {c}")));
    }
    Ok(out)
}

/// 이항 연산의 층(우선순위 낮은 것부터).
const LEVELS: [&[&str]; 6] = [&["||"], &["&&"], &["==", "!="], &["<", "<=", ">", ">="], &["+", "-"], &["*", "/", "%"]];

/// 낱말 목록을 읽어 내려가는 파서.
struct Parser {
    /// 낱말 목록.
    tk: Vec<Tok>,
    /// 지금 자리.
    p: usize,
}

impl Parser {
    /// 지금 낱말이 연산자 `op`인가.
    fn at_op(&self, op: &str) -> bool {
        matches!(self.tk.get(self.p), Some(Tok::Op(o)) if *o == op)
    }

    /// 연산자 `op`를 먹는다. 없으면 오류.
    fn eat(&mut self, op: &str) -> Result<(), ParseError> {
        if self.at_op(op) {
            self.p += 1;
            Ok(())
        } else {
            Err(ParseError(format!("'{op}'가 있어야 함")))
        }
    }

    /// 층 `lv`의 이항 연산(왼쪽부터 묶음).
    fn bin(&mut self, lv: usize) -> Result<Node, ParseError> {
        if lv >= LEVELS.len() {
            return self.unary();
        }
        let mut l = self.bin(lv + 1)?;
        while let Some(Tok::Op(o)) = self.tk.get(self.p) {
            if !LEVELS[lv].contains(o) {
                break;
            }
            let op = BinOp::by_op(o).ok_or_else(|| ParseError(format!("모르는 연산: {o}")))?;
            self.p += 1;
            let r = self.bin(lv + 1)?;
            l = Node::Bin(op, Box::new(l), Box::new(r));
        }
        Ok(l)
    }

    /// 단항 `-` · `!`.
    fn unary(&mut self) -> Result<Node, ParseError> {
        if self.at_op("-") || self.at_op("!") {
            let op = if self.at_op("-") { UnOp::Neg } else { UnOp::Not };
            self.p += 1;
            return Ok(Node::Un(op, Box::new(self.unary()?)));
        }
        self.atom()
    }

    /// 수 · 글자 · 괄호 · 함수 부름 · 이름.
    fn atom(&mut self) -> Result<Node, ParseError> {
        let Some(x) = self.tk.get(self.p).cloned() else {
            return Err(ParseError("식이 끝남".into()));
        };
        self.p += 1;
        match x {
            Tok::Num(v) => Ok(Node::Num(v)),
            Tok::Str(s) => Ok(Node::Str(s)),
            Tok::Op("(") => {
                let e = self.bin(0)?;
                self.eat(")")?;
                Ok(e)
            }
            Tok::Id(name) => {
                if self.at_op("(") {
                    let f = Func::by_name(&name).ok_or_else(|| ParseError(format!("모르는 함수: {name}")))?;
                    self.p += 1;
                    let mut args = Vec::new();
                    if self.p < self.tk.len() && !self.at_op(")") {
                        args.push(self.bin(0)?);
                        while self.at_op(",") {
                            self.p += 1;
                            args.push(self.bin(0)?);
                        }
                    }
                    self.eat(")")?;
                    let (a, b) = f.arity();
                    if args.len() < a || args.len() > b {
                        return Err(ParseError(format!("{name}의 인수 수가 맞지 않음")));
                    }
                    return Ok(Node::Call(f, args));
                }
                Ok(match name.as_str() {
                    "true" => Node::Num(1.0),
                    "false" => Node::Num(0.0),
                    _ => Node::Var(name),
                })
            }
            Tok::Op(o) => Err(ParseError(format!("여기에 올 수 없음: {o}"))),
        }
    }
}

/// 글자 식 → 트리.
fn parse_tree(src: &str) -> Result<Node, ParseError> {
    let mut ps = Parser { tk: tokenize(src)?, p: 0 };
    let e = ps.bin(0)?;
    if let Some(t) = ps.tk.get(ps.p) {
        return Err(ParseError(format!("남은 글자: {}", t.show())));
    }
    Ok(e)
}

/// 수가 아니면 계산 오류.
fn num(v: Value, what: &str) -> Result<f64, EvalError> {
    match v {
        Value::Num(x) => Ok(x),
        Value::Str(s) => Err(EvalError::Type(format!("{what}에 글자 '{s}'"))),
    }
}

/// JS `Math.min` — NaN이 하나라도 있으면 NaN, -0이 0보다 작다.
fn js_min(xs: &[f64]) -> f64 {
    let mut r = f64::INFINITY;
    for &x in xs {
        if x.is_nan() {
            return f64::NAN;
        }
        if x < r || (x == 0.0 && r == 0.0 && x.is_sign_negative()) {
            r = x;
        }
    }
    r
}

/// JS `Math.max` — NaN이 하나라도 있으면 NaN, 0이 -0보다 크다.
fn js_max(xs: &[f64]) -> f64 {
    let mut r = f64::NEG_INFINITY;
    for &x in xs {
        if x.is_nan() {
            return f64::NAN;
        }
        if x > r || (x == 0.0 && r == 0.0 && x.is_sign_positive()) {
            r = x;
        }
    }
    r
}

/// JS `Math.pow` — C의 pow와 다른 자리(지수 NaN, ±1의 무한 거듭제곱)는 NaN.
fn js_pow(x: f64, y: f64) -> f64 {
    if y.is_nan() || (x.abs() == 1.0 && y.is_infinite()) {
        return f64::NAN;
    }
    x.powf(y)
}

/// 트리 하나를 계산한다(JS `evaluate`와 같은 차례 — 왼쪽 먼저, 인수는 앞에서부터).
fn eval_node<E: Env + ?Sized>(n: &Node, env: &E) -> Result<Value, EvalError> {
    Ok(match n {
        Node::Num(v) => Value::Num(*v),
        Node::Str(s) => Value::Str(s.clone()),
        Node::Var(name) => env.get(name).cloned().ok_or_else(|| EvalError::Missing(name.clone()))?,
        Node::Un(UnOp::Neg, e) => Value::Num(-num(eval_node(e, env)?, "단항 -")?),
        Node::Un(UnOp::Not, e) => Value::from(!eval_node(e, env)?.truth()),
        Node::Call(Func::If, args) => {
            return if eval_node(&args[0], env)?.truth() { eval_node(&args[1], env) } else { eval_node(&args[2], env) };
        }
        Node::Call(f, args) => {
            let mut xs = Vec::with_capacity(args.len());
            for a in args {
                xs.push(eval_node(a, env)?);
            }
            let xs = xs.into_iter().map(|v| num(v, f.name())).collect::<Result<Vec<f64>, _>>()?;
            Value::Num(match f {
                Func::Min => js_min(&xs),
                Func::Max => js_max(&xs),
                Func::Floor => xs[0].floor(),
                Func::Ceil => xs[0].ceil(),
                Func::Round => (xs[0] + 0.5).floor(),
                Func::Abs => xs[0].abs(),
                Func::Pow => js_pow(xs[0], xs[1]),
                Func::If => unreachable!("if는 위에서 계산한다"),
            })
        }
        Node::Bin(BinOp::And, l, r) => Value::from(eval_node(l, env)?.truth() && eval_node(r, env)?.truth()),
        Node::Bin(BinOp::Or, l, r) => Value::from(eval_node(l, env)?.truth() || eval_node(r, env)?.truth()),
        Node::Bin(op, l, r) => {
            let a = eval_node(l, env)?;
            let b = eval_node(r, env)?;
            bin(*op, a, b)?
        }
    })
}

/// 짧게 끊지 않는 이항 연산.
fn bin(op: BinOp, a: Value, b: Value) -> Result<Value, EvalError> {
    use std::cmp::Ordering;
    Ok(match op {
        BinOp::Eq => Value::from(a == b),
        BinOp::Ne => Value::from(a != b),
        BinOp::Add => match (a, b) {
            (Value::Num(x), Value::Num(y)) => Value::Num(x + y),
            (Value::Str(x), Value::Str(y)) => Value::Str(x + &y),
            (a, b) => return Err(EvalError::Type(format!("+에 수와 글자 ({a:?}, {b:?})"))),
        },
        BinOp::Lt | BinOp::Le | BinOp::Gt | BinOp::Ge => {
            let ord: Option<Ordering> = match (&a, &b) {
                (Value::Num(x), Value::Num(y)) => x.partial_cmp(y),
                // JS는 글자를 UTF-16 단위로 비교한다.
                (Value::Str(x), Value::Str(y)) => Some(x.encode_utf16().cmp(y.encode_utf16())),
                _ => return Err(EvalError::Type(format!("{}에 수와 글자 ({a:?}, {b:?})", op.op()))),
            };
            Value::from(match (op, ord) {
                (_, None) => false,
                (BinOp::Lt, Some(o)) => o == Ordering::Less,
                (BinOp::Le, Some(o)) => o != Ordering::Greater,
                (BinOp::Gt, Some(o)) => o == Ordering::Greater,
                (_, Some(o)) => o != Ordering::Less,
            })
        }
        BinOp::Sub | BinOp::Mul | BinOp::Div | BinOp::Rem => {
            let x = num(a, op.op())?;
            let y = num(b, op.op())?;
            Value::Num(match op {
                BinOp::Sub => x - y,
                BinOp::Mul => x * y,
                BinOp::Div => x / y,
                _ => x % y,
            })
        }
        BinOp::And | BinOp::Or => unreachable!("&& · ||는 짧게 끊으며 위에서 계산한다"),
    })
}

#[cfg(test)]
mod tests {
    //! 문법의 뼈대(JS와의 동등성은 tests/expr_cases.rs).
    use super::{EvalError, Expr, Value};

    /// 계산 도우미.
    fn ev(src: &str, env: &[(&str, Value)]) -> Result<Value, EvalError> {
        Expr::parse(src).expect("파싱").eval(env)
    }

    /// 우선순위와 이름 목록.
    #[test]
    fn precedence_and_names() {
        assert_eq!(ev("1+2*3", &[]), Ok(Value::Num(7.0)));
        assert_eq!(ev("1-2-3", &[]), Ok(Value::Num(-4.0)));
        let e = Expr::parse("max(1,round((2+lv+day+w*2)*k))+lv").expect("파싱");
        assert_eq!(e.names(), ["lv", "day", "w", "k"]);
    }

    /// 짧게 끊기와 오류 종류.
    #[test]
    fn short_circuit_and_errors() {
        assert_eq!(ev("0&&nope", &[]), Ok(Value::Num(0.0)));
        assert_eq!(ev("if(1,2,nope)", &[]), Ok(Value::Num(2.0)));
        assert_eq!(ev("nope", &[]), Err(EvalError::Missing("nope".into())));
        assert!(matches!(ev("'a'*2", &[]), Err(EvalError::Type(_))));
        assert!(Expr::parse("foo(1)").is_err());
        assert!(Expr::parse("pow(1)").is_err());
        assert!(Expr::parse("(1').'").is_err());
    }
}
