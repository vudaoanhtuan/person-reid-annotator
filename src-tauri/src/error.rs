use serde::{Serialize, Serializer};

/// Application error type that is serializable so it can cross the Tauri IPC
/// boundary and surface as a rejected promise on the frontend.
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),

    #[error("no dataset is currently open")]
    NoDataset,

    #[error("invalid dataset: {0}")]
    InvalidDataset(String),

    #[error("not found: {0}")]
    NotFound(String),
}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

pub type CmdResult<T> = Result<T, AppError>;
