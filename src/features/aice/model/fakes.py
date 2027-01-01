# 브라우저에서는 텐서플로를 돌릴 수 없고 그래프도 그리지 않는다.
# 쓴 설정이 맞는지만 보려고, 부른 것을 적어 두는 가짜 모듈을 둔다.
import sys, types

class CodeError(Exception):
    pass

def _module(name, **items):
    mod = types.ModuleType(name)
    mod.__dict__.update(items)
    mod.__path__ = []
    sys.modules[name] = mod
    return mod

calls = []

class _Recorder:
    """plt.plot(...)처럼 부른 이름과 인자를 적는다"""
    def __init__(self, prefix):
        self._prefix = prefix
    def __getattr__(self, name):
        if name.startswith('__'):
            raise AttributeError(name)
        def call(*args, **kwargs):
            calls.append((self._prefix + '.' + name, args, kwargs))
            return self
        return call

def _recorder_module(name, prefix, names):
    rec = _Recorder(prefix)
    return _module(name, **{each: getattr(rec, each) for each in names})

_plt = _recorder_module('matplotlib.pyplot', 'plt', 'plot title xlabel ylabel legend show figure hist scatter bar boxplot subplot xticks yticks grid tight_layout axis imshow'.split())
_module('matplotlib', pyplot=_plt)
_recorder_module('seaborn', 'sns', 'countplot heatmap jointplot boxplot histplot scatterplot barplot pairplot lineplot distplot kdeplot regplot violinplot set'.split())

ACTIVATIONS = {None, 'linear', 'relu', 'sigmoid', 'softmax', 'tanh', 'elu', 'selu', 'swish', 'leaky_relu'}

class Layer:
    def __init__(self, kind, units=None, activation=None, rate=None, width=None):
        self.kind, self.units, self.activation, self.rate, self.width = kind, units, activation, rate, width

def _width(input_shape, input_dim):
    if input_shape is not None:
        if not isinstance(input_shape, (tuple, list)):
            raise CodeError("input_shape는 (열 개수,)처럼 쉼표가 있는 괄호로 써요.")
        return input_shape[0]
    return input_dim

def Dense(units, activation=None, input_shape=None, input_dim=None, **kwargs):
    if activation not in ACTIVATIONS:
        raise CodeError(f"activation='{activation}'은 없는 이름이에요.")
    return Layer('Dense', units=units, activation=activation, width=_width(input_shape, input_dim))

def Dropout(rate, **kwargs):
    if not 0 <= rate < 1:
        raise CodeError("Dropout에는 0.2처럼 0과 1 사이 비율을 써요.")
    return Layer('Dropout', rate=rate)

def BatchNormalization(**kwargs):
    return Layer('BatchNormalization')

def Input(shape, **kwargs):
    return Layer('Input', width=_width(shape, None))

LOSSES = {'binary_crossentropy', 'categorical_crossentropy', 'sparse_categorical_crossentropy', 'mse', 'mae', 'mean_squared_error', 'mean_absolute_error'}
OPTIMIZERS = {'adam', 'sgd', 'rmsprop', 'adagrad', 'nadam'}

class Optimizer:
    def __init__(self, learning_rate=0.001, **kwargs):
        self.learning_rate = learning_rate

class Adam(Optimizer): pass
class SGD(Optimizer): pass
class RMSprop(Optimizer): pass

class EarlyStopping:
    def __init__(self, monitor='val_loss', patience=0, restore_best_weights=False, mode='auto', verbose=0, min_delta=0):
        self.monitor, self.patience, self.restore_best_weights = monitor, patience, restore_best_weights

class ModelCheckpoint:
    def __init__(self, filepath, monitor='val_loss', save_best_only=False, save_weights_only=False, mode='auto', verbose=0):
        self.filepath, self.monitor, self.save_best_only = filepath, monitor, save_best_only

class History:
    def __init__(self, history):
        self.history = history

class Sequential:
    def __init__(self, layers=None):
        self.all_layers = []
        self.loss = self.optimizer = self.metrics = self.fitted = None
        for layer in layers or []:
            self.add(layer)
    def add(self, layer):
        if not isinstance(layer, Layer):
            raise CodeError("모델에는 Dense, Dropout 같은 층만 넣어요.")
        self.all_layers.append(layer)
    @property
    def layers(self):
        return [layer for layer in self.all_layers if layer.kind != 'Input']
    @property
    def width(self):
        return self.all_layers[0].width if self.all_layers else None
    @property
    def dense(self):
        return [layer for layer in self.layers if layer.kind == 'Dense']
    def summary(self):
        print('Sequential', [layer.units or layer.kind for layer in self.layers])
    def compile(self, optimizer='rmsprop', loss=None, metrics=None, **kwargs):
        if isinstance(optimizer, str) and optimizer.lower() not in OPTIMIZERS:
            raise CodeError(f"optimizer='{optimizer}'은 없는 이름이에요.")
        if isinstance(loss, str) and loss not in LOSSES:
            raise CodeError(f"loss='{loss}'은 없는 이름이에요.")
        if metrics is not None and not isinstance(metrics, (list, tuple)):
            raise CodeError("metrics는 ['accuracy']처럼 대괄호로 감싸요.")
        self.optimizer = optimizer.lower() if isinstance(optimizer, str) else type(optimizer).__name__.lower()
        self.loss, self.metrics = loss, list(metrics or [])
    def fit(self, x, y, epochs=1, batch_size=None, validation_data=None, validation_split=0, callbacks=None, verbose=1, **kwargs):
        if self.loss is None:
            raise CodeError("fit 전에 compile을 먼저 해요.")
        if len(x) != len(y):
            raise CodeError("X와 y의 행 개수가 달라요. 학습 데이터끼리 넣었는지 보세요.")
        if validation_data is not None and not (isinstance(validation_data, (tuple, list)) and len(validation_data) == 2):
            raise CodeError("validation_data는 (X, y)처럼 괄호로 묶어요.")
        if callbacks is not None and not isinstance(callbacks, (list, tuple)):
            raise CodeError("callbacks는 [es, mc]처럼 대괄호로 감싸요.")
        names = ['loss'] + ['accuracy' if each == 'acc' else each for each in self.metrics]
        if validation_data is not None or validation_split:
            names += ['val_' + each for each in names]
        for callback in callbacks or []:
            if callback.monitor not in names:
                raise CodeError(f"monitor='{callback.monitor}'을 볼 수 없어요. 검증 데이터를 넣었는지 보세요.")
        self.fitted = dict(x=x, y=y, epochs=epochs, batch_size=batch_size, validation_data=validation_data, validation_split=validation_split, callbacks=list(callbacks or []))
        return History({each: [1 / (step + 1) for step in range(epochs)] for each in names})
    def predict(self, x, **kwargs):
        import numpy as np
        units = self.dense[-1].units if self.dense else 1
        rng = np.random.RandomState(0)
        out = rng.rand(len(x), units)
        return out / out.sum(axis=1, keepdims=True) if units > 1 else out
    def evaluate(self, x, y, **kwargs):
        return [0.3] + [0.8 for _ in self.metrics]

def to_categorical(y, num_classes=None):
    import numpy as np
    y = np.asarray(y).astype(int)
    return np.eye(num_classes or y.max() + 1)[y]

def _install(root):
    models = _module(root + '.models', Sequential=Sequential)
    layers = _module(root + '.layers', Dense=Dense, Dropout=Dropout, BatchNormalization=BatchNormalization, Input=Input)
    callbacks = _module(root + '.callbacks', EarlyStopping=EarlyStopping, ModelCheckpoint=ModelCheckpoint)
    optimizers = _module(root + '.optimizers', Adam=Adam, SGD=SGD, RMSprop=RMSprop)
    utils = _module(root + '.utils', to_categorical=to_categorical)
    return _module(root, models=models, layers=layers, callbacks=callbacks, optimizers=optimizers, utils=utils, Sequential=Sequential, Input=Input)

_keras = _install('tensorflow.keras')
_install('keras')
_module('tensorflow', keras=_keras, random=types.SimpleNamespace(set_seed=lambda seed: None))
