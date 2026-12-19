//! 실행 인자 — `wandering-wizard [--port N] [--root 폴더] [--save 파일] [--seed N] [--engine run|stub] [--no-open]`.

use std::path::PathBuf;

/// 기본 포트(`sh run.sh`의 1단계 판과 같다).
pub const DEFAULT_PORT: u16 = 8950;
/// 판 밖 저장 파일의 기본 자리 — 뿌리 폴더에서.
pub const DEFAULT_SAVE: &str = "save/meta.json";
/// 판 안 저장 파일의 이름 — 판 밖 저장 파일과 같은 폴더에 둔다(docs/SAVE.md).
pub const RUN_SAVE_NAME: &str = "run.json";

/// 읽은 실행 인자.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Args {
    /// 받는 포트(`127.0.0.1`에만 연다).
    pub port: u16,
    /// 뿌리 폴더 — `index.html` · `data/` · `view/`가 있는 곳(레포).
    pub root: PathBuf,
    /// 판 밖 저장 파일(없으면 뿌리 폴더의 [`DEFAULT_SAVE`]).
    pub save: Option<PathBuf>,
    /// 씨앗(없으면 현실 시각에서).
    pub seed: Option<u32>,
    /// 브라우저를 열지 않는다(시험).
    pub no_open: bool,
    /// 가짜 엔진으로 띄운다(진입점 · 통로만 볼 때).
    pub stub: bool,
}

/// 쓰는 법.
pub const USAGE: &str = "쓰는 법: wandering-wizard [--port N] [--root 폴더] [--save 파일] [--seed N] [--engine run|stub] [--no-open]";

/// 인자를 읽는다(프로그램 이름 뒤의 것). 모르는 인자 · 빠진 값은 까닭을 단 글.
pub fn parse(args: &[String]) -> Result<Args, String> {
    let mut a = Args { port: DEFAULT_PORT, root: PathBuf::from("."), save: None, seed: None, no_open: false, stub: false };
    let mut it = args.iter();
    while let Some(k) = it.next() {
        let mut val = |name: &str| it.next().cloned().ok_or_else(|| format!("{name} 뒤에 값이 없음\n{USAGE}"));
        match k.as_str() {
            "--port" => a.port = val("--port")?.parse().map_err(|_| format!("--port는 1~65535의 수\n{USAGE}"))?,
            "--root" => a.root = PathBuf::from(val("--root")?),
            "--save" => a.save = Some(PathBuf::from(val("--save")?)),
            "--seed" => a.seed = Some(val("--seed")?.parse().map_err(|_| format!("--seed는 0~4294967295의 수\n{USAGE}"))?),
            "--no-open" => a.no_open = true,
            "--engine" => match val("--engine")?.as_str() {
                "run" => a.stub = false,
                "stub" => a.stub = true,
                e => return Err(format!("--engine은 run 또는 stub (받은 것: {e})\n{USAGE}")),
            },
            "-h" | "--help" => return Err(USAGE.to_string()),
            _ => return Err(format!("모르는 인자: {k}\n{USAGE}")),
        }
    }
    if a.port == 0 {
        return Err(format!("--port는 1~65535의 수\n{USAGE}"));
    }
    Ok(a)
}

impl Args {
    /// 판 밖 저장 파일의 자리.
    pub fn save_path(&self) -> PathBuf {
        self.save.clone().unwrap_or_else(|| self.root.join(DEFAULT_SAVE))
    }
}

#[cfg(test)]
mod tests {
    //! 인자 읽기.
    use super::{parse, DEFAULT_PORT};
    use std::path::PathBuf;

    /// 글자 목록으로.
    fn s(v: &[&str]) -> Vec<String> {
        v.iter().map(|x| x.to_string()).collect()
    }

    /// 기본값과 고친 값.
    #[test]
    fn parses() {
        let a = parse(&[]).unwrap();
        assert_eq!((a.port, a.root.clone(), a.no_open), (DEFAULT_PORT, PathBuf::from("."), false));
        assert_eq!(a.save_path(), PathBuf::from("./save/meta.json"));
        let a = parse(&s(&["--port", "8781", "--root", "/r", "--seed", "7", "--no-open", "--save", "/tmp/m.json"])).unwrap();
        assert_eq!((a.port, a.seed, a.no_open), (8781, Some(7), true));
        assert_eq!(a.save_path(), PathBuf::from("/tmp/m.json"));
        assert!(parse(&s(&["--port"])).is_err());
        assert!(parse(&s(&["--port", "0"])).is_err());
        assert!(parse(&s(&["--port", "x"])).is_err());
        assert!(parse(&s(&["--what"])).is_err());
        assert!(parse(&s(&["--engine", "stub"])).unwrap().stub);
        assert!(parse(&s(&["--engine", "x"])).is_err());
    }
}
