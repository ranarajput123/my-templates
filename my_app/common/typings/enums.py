from enum import Enum


class DEPLOYMENT_STAGE_ENUM(str, Enum):
    LOCAL = 'LOCAL'
    TEST = 'TEST'
    NON_PROD = 'NON_PROD'
    PROD = 'PROD'
