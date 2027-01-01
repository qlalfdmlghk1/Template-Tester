# 문제마다 새 자리에서 준비 코드, 쓴 코드, 확인 코드를 차례로 돌린다
import io, re, contextlib, json, warnings
import numpy as np, pandas as pd

warnings.filterwarnings('ignore')

def _make_data():
    """통신사 이탈 데이터를 흉내 낸 작은 표"""
    rng = np.random.RandomState(7)
    n = 200
    tenure = rng.randint(1, 72, n)
    charge = (30 + rng.rand(n) * 80).round(1)
    score = charge / 110 - tenure / 72 + rng.normal(0, 0.25, n)
    return pd.DataFrame({
        'id': [f'C{i:03d}' for i in range(n)],
        'age': rng.randint(20, 70, n),
        'tenure': tenure,
        'charge': charge,
        'gender': rng.choice(['F', 'M'], n),
        'contract': rng.choice(['month', 'one', 'two'], n),
        'churn': np.where(score > 0.1, 'Yes', 'No'),
    })

def _base():
    from sklearn.model_selection import train_test_split
    df = _make_data()
    X = df[['age', 'tenure', 'charge']].copy()
    y = (df['churn'] == 'Yes').astype(int)
    parts = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    return {'np': np, 'pd': pd, 'df': df, 'X': X, 'y': y, 'X_train': parts[0], 'X_test': parts[1], 'y_train': parts[2], 'y_test': parts[3], 'CodeError': CodeError, 'calls': calls}

def need(ok, message):
    if not ok:
        raise CodeError(message)

def called(name):
    return [(args, kwargs) for each, args, kwargs in calls if each == name]

_EXPLAINS = {
    'NameError': '이름이 틀렸거나 import가 빠졌어요.',
    'SyntaxError': '괄호, 쉼표, 따옴표를 확인하세요.',
    'IndentationError': '줄 앞의 빈칸을 확인하세요.',
    'KeyError': '열 이름을 확인하세요.',
    'AttributeError': '그런 메서드나 속성이 없어요. 철자를 확인하세요.',
    'ModuleNotFoundError': '모듈 이름을 확인하세요.',
    'ImportError': '가져올 이름을 확인하세요.',
}

def grade(setup, code, check):
    calls.clear()
    space = _base()
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(setup, space)
            calls.clear()
            exec(compile(code, '답', 'exec'), space)
    except CodeError as error:
        return json.dumps({'isCorrect': False, 'message': str(error)})
    except BaseException as error:
        name = type(error).__name__
        text = f'{name}: {error}'.replace("No module named", "없는 모듈").splitlines()[0]
        text = re.sub(r" \((/lib|답).*", "", text)[:160]
        return json.dumps({'isCorrect': False, 'message': f"{text} → {_EXPLAINS.get(name, '넣은 값과 괄호를 확인하세요.')}"})
    space.update(need=need, called=called)
    try:
        exec(check, space)
    except CodeError as error:
        return json.dumps({'isCorrect': False, 'message': str(error)})
    except KeyError as error:
        return json.dumps({'isCorrect': False, 'message': f'{error} 이름으로 저장했는지 보세요.'})
    except NameError as error:
        return json.dumps({'isCorrect': False, 'message': f"{getattr(error, 'name', '')} 이름으로 저장했는지 보세요."})
    except Exception:
        return json.dumps({'isCorrect': False, 'message': '결과가 문제와 달라요. 외울 코드와 견줘 보세요.'})
    return json.dumps({'isCorrect': True, 'message': ''})
