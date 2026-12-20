# Next-Day Weather Prediction in Karnataka: A Ten-Year Comparison Across Twelve Grid Points

M. Charan Teja Reddy, Mamilla Ram Charan, M. K. Tushit Vijay, and Mallappa

Department of Artificial Intelligence and Machine Learning  
New Horizon College of Engineering, Bengaluru, Karnataka, India

Abstract—An agricultural dashboard can offer several weather models, yet a more complex model is useful only if it improves on simpler choices. We compared seven methods for estimating next-day maximum air temperature and the probability of at least 1 mm of daily precipitation. We used 43,836 grid-days of ERA5 reanalysis for 12 locations in Karnataka, India, over 2016–2025. Annual expanding-window tests yielded 13,152 grid-days per target in 2023–2025. Ridge regression had the lowest pooled temperature mean absolute error (0.829 °C), compared with 0.883 °C for persistence. Logistic regression had the lowest pooled Brier score (0.11777), compared with 0.15444 for calendar-month event frequency. In a separate 2025 test excluding each target grid from training, boosting led logistic regression by 0.00020 Brier units. A paired block interval included zero. The results support retaining regularized linear models as competitive references in AgriSense. The retrospective comparison does not establish operational forecast skill or performance at individual farms.

Index Terms—Agricultural decision support, ERA5, forecast verification, precipitation, spatial transfer, Karnataka.

## I. INTRODUCTION

A grower who sees a rain probability on a phone might reasonably ask what the number adds to the knowledge that this is a wet month. An engineer faces a related question. If recent weather and the time of year are available, does a tree ensemble improve enough on a simple model to justify maintaining it? We examine that question for the regional weather component of AgriSense, a student project intended to support tomato monitoring.

The distinction between regional conditions and plant measurements matters in this application. Water availability around a tomato plant depends on the growing medium, irrigation and crop development [1]. Water on a detector plate cannot establish how much rain fell, and a regional precipitation estimate cannot determine whether the roots of a covered plant received water. We therefore limit the prediction targets to two quantities defined consistently in a weather archive.

We ask whether tree ensembles reduce next-day errors compared with historical references and regularized regression, whether the ranking holds when a location is excluded from fitting, and how much each model gains from access to other weather variables. We report comparisons across dates, seasons and sites so that a small average advantage can be distinguished from a consistent one.

## II. BACKGROUND AND SCOPE

Agricultural Internet of Things systems connect observations to interfaces that growers use to interpret conditions [2]. Field sensor calibration is itself a source of uncertainty. Adla et al. [3] showed how low-cost soil sensors can be assessed against laboratory references. A weather model comparison cannot replace that experimental step. We deliberately omit the uncalibrated soil probe from this study.

ERA5 provides a physically consistent reconstruction of the atmosphere that combines observations with model information [4]. Reanalysis offers broad temporal coverage but may incorporate information unavailable at forecast issue time. The question here concerns the predictability of a stored daily series from earlier values. An operational test would require archived issue times and observations independent of the source used for fitting.

WeatherBench 2 [5] illustrates the value of common inputs, explicit reference methods and reproducible evaluation in global weather modelling. Our scope is narrower. Every fitted model receives the same small set of local weather histories. No atmospheric forecast fields or neighbouring grids enter the predictor vector. The comparison addresses a dashboard with access to recent daily records, rather than a replacement for numerical weather prediction.

## III. DATA AND EXPERIMENTAL DESIGN

### A. Daily archive and quality checks

We requested daily ERA5 series through the Open-Meteo Historical Weather API [6] for Bengaluru, Kolar, Chikkaballapur, Mysuru, Mandya, Hassan, Tumakuru, Chitradurga, Davanagere, Shivamogga, Belagavi and Ballari. The city names identify query locations. Returned coordinates identify grid points, which differ from the city centres. The sites form a purposive sample and do not represent every agricultural zone of Karnataka.

The archive spans 1 January 2016 through 31 December 2025 in Indian Standard Time. Each of the 12 distinct grid points returned 3,653 daily records, including three leap days. We verified the calendar, units, time offset, finite values, nonnegative precipitation and wind, and the ordering of minimum and maximum temperatures. All series passed without imputation. The repository records the request URLs, returned grid coordinates and hashes of normalized daily data [7].

### B. Predictors and outcomes

For target day t, the first outcome is daily maximum air temperature at 2 m in degrees Celsius. The second equals one when total precipitation on t is at least 1 mm and zero otherwise. This threshold defines a repeatable event for analysis. It is not a crop watering threshold.

The four input series are daily maximum and minimum air temperature, precipitation total and maximum wind speed at 10 m. We transformed precipitation P to ln(1 + P) before constructing predictors. Each series contributes values at lags 1, 2 and 7 days and means over the previous 7 and 28 days. Sine and cosine of the target day of year, using a period of 365.25 days, give 22 predictors in total. All weather inputs end on day t − 1. The first 28 days at each location supply history only.

### C. Temporal and spatial evaluation

We used time-ordered evaluation [8]. In the local experiment, each grid had its own model. The first fit used 2016–2022 and predicted 2023. We expanded training through 2023 to predict 2024 and through 2024 to predict 2025. Parameters remained fixed within each test year, while the preceding daily inputs advanced with the target date. Each grid contributed 1,096 test dates.

For spatial transfer, we withheld one grid at a time, pooled the other 11 through 2024, then evaluated the omitted grid in 2025. All 12 grids served once as the omitted location. Each test site still supplied its recent weather as predictors. The experiment tests transfer of fitted parameters to a location with a history. It cannot assess a site without historical inputs. The 4,380 transfer outcomes per target coincide with the local 2025 dates and are reported separately.

### D. Comparators and fitted models

For temperature the four references were yesterday’s value, the trailing seven-day median, the trailing 28-day median and the training median for the target calendar month. For rain we used yesterday’s binary event and the corresponding event frequencies. Calendar-month estimates use training grids only. Medians and event frequencies are natural historical summaries for absolute and squared loss, respectively.

We standardized predictors within each training fold for ridge regression (α = 1) and logistic regression (C = 1). Random forests [9] used 48 trees, maximum depth 10, a minimum of eight observations per leaf and 60% of features per split. Histogram gradient boosting [10] used 80 iterations, learning rate 0.06, at most 15 leaves and L2 regularization of 1. We disabled early stopping and fixed tree seeds at 42. The implementation uses scikit-learn [11]. We did not tune these settings separately for each location.

### E. Scoring and uncertainty

We scored continuous predictions using mean absolute error (MAE) and binary probabilities using the Brier score (BS) [12]. For N grid-days with temperature y, estimate ŷ, rain indicator o and probability p, the losses are

MAE = (1/N) Σᵢ |yᵢ − ŷᵢ|,                         (1)

BS = (1/N) Σᵢ (pᵢ − oᵢ)².                            (2)

Each grid-day has equal weight. We formed daily paired loss differences by subtracting candidate loss from reference loss and averaging over the 12 grids on the same date. A positive difference favours the candidate. Keeping all sites together preserves their shared weather on each resampled date.

We drew 2,000 circular block bootstrap samples [13] with a fixed seed, concatenating random 14-day blocks to the original series length. We report percentile intervals from the 2.5th to 97.5th percentiles and check 7- and 28-day blocks. The intervals describe sensitivity to the choice of dates, conditional on the fitted models and selected sites. Seasonal variation, wraparound and multiple comparisons limit formal inference.

## IV. RESULTS

TABLE I.   POOLED NEXT-DAY LOSSES

| Method | Local T | Local P | Away T | Away P |
|---|---|---|---|---|
| Yesterday | 0.883 | 0.17412 | 0.884 | 0.16667 |
| 7 days | 1.104 | 0.15713 | 1.088 | 0.16013 |
| 28 days | 1.376 | 0.16335 | 1.308 | 0.16517 |
| Calendar | 1.437 | 0.15444 | 1.813 | 0.16113 |
| Linear | 0.829 | 0.11777 | 0.815 | 0.11682 |
| Forest | 0.837 | 0.12014 | 0.829 | 0.11767 |
| Boost | 0.832 | 0.12106 | 0.823 | 0.11662 |

T is temperature MAE (°C). P is rain Brier score. Away denotes the held-out grid test in 2025. Linear denotes ridge or logistic regression. Bold marks the minimum in each column.

### A. Local performance

Ridge regression reduced MAE by 0.0539 °C relative to persistence, with a 14-day block interval of [0.0370, 0.0699] °C. The reduction was about 6.1%. Compared with boosting, the estimated gain was only 0.0027 °C, with an interval of [−0.0123, 0.0188] °C. The observed ranking offers little evidence that ridge will consistently beat boosting on new dates.

Logistic regression reduced the Brier score by 0.03667 relative to calendar-month frequency, the strongest pooled historical rain reference. Its interval was [0.02689, 0.04767]. Compared with boosting the gain was 0.00329 [0.00111, 0.00576]. For both targets the intervals against the strongest historical reference remained above zero with either alternative block length.

### B. Variation across locations and seasons

Ridge led the temperature comparison in seven locations and boosting led in five. Logistic regression led the rain comparison in nine locations, the forest in two and boosting in one. These counts describe the selected grids. Neighbouring sites are exposed to some of the same weather systems.

See [the location breakdown](published/scores.csv) for the underlying local site scores. The PDF includes a plot of boosting loss minus linear model loss.

The temperature comparison varied with the time of year. During June–September, ridge achieved 0.919 °C MAE compared with 1.006 °C for persistence. During January–February, boosting led at 0.614 °C compared with 0.648 °C for persistence. The seasonal groups use fixed calendar months rather than estimates of monsoon onset.

### C. Transfer to an omitted grid

The 2025 local and transfer experiments use the same targets, which allows a direct comparison. Ridge MAE rose from 0.812 °C locally to 0.815 °C in transfer. Logistic Brier score rose from 0.11618 to 0.11682. Boosting achieved 0.11662 in transfer. Its advantage over logistic regression was 0.00020, with interval [−0.00244, 0.00300]. A choice based on that gap alone would be difficult to defend.

### D. Which predictors helped?

We repeated the local linear fits with restricted feature sets. Calendar terms alone describe smooth annual variation. The own-history variant adds only maximum temperature for the temperature task or transformed precipitation for the rain task. Weather alone includes all twenty lag and average features without calendar terms.

TABLE II.   LOCAL FEATURE ABLATION

| Input family | MAE (°C) | Brier score |
|---|---|---|
| Calendar alone | 1.827 | 0.15743 |
| Calendar + own history | 0.848 | 0.11971 |
| All weather histories | 0.831 | 0.11961 |
| Full model | 0.829 | 0.11777 |

Most of the improvement over the calendar-only model came from adding the target’s own history. Adding the other three weather histories to that combination reduced temperature MAE by a further 0.019 °C and rain Brier score by 0.00194. These differences measure incremental performance for the chosen specification. They do not identify causal effects.

## V. DISCUSSION AND LIMITATIONS

A model that leads on mean probability loss can still miss more wet days at a chosen alert threshold. Of the 13,152 local grid-days, 4,798 met the precipitation criterion. At a probability threshold of 0.5, logistic regression identified 3,511 and generated 950 false alarms. Boosting identified 3,680 and generated 1,195 false alarms. It detected 169 additional events at the cost of 245 additional false alarms. The appropriate trade-off depends on the decision facing the grower.

The experiment has three important limits. First, ERA5 availability and revisions mean that completed previous-day records might be unavailable at the time a live advisory is issued. Second, fitting on nearby grids can exploit regional similarities. A more stringent test would withhold a whole geographic region. Third, three test years leave uncertainty about unusual seasons. The comparison is exploratory and the reported intervals do not account for all model selection decisions.

An operational follow-up should archive predictions before each target day, record issue time and data latency, and use independent station measurements for verification. A forecast from the public weather service at the same lead time would provide a practical comparison. The physical rain plate remains useful for demonstrating wetness but cannot provide the millimetre measurements required by this protocol.

## VI. CONCLUSION

Regularized regression achieved the lowest pooled local losses for both tasks. The stronger result is the improvement over simple historical forecasts. Differences between fitted methods were much smaller and sometimes reversed across sites or alert criteria. For AgriSense, the next research priority is to test these comparisons against independent observations received on a realistic schedule.

## ACKNOWLEDGMENT

The project was guided by Dr. Sindhuja R, New Horizon College of Engineering. The study uses modified ERA5 data via Open-Meteo (CC BY 4.0). OpenAI ChatGPT assisted with research design, code generation and execution, statistical analysis, figures and drafting throughout the paper.

## REFERENCES

[1]  P. Steduto, T. C. Hsiao, E. Fereres, and D. Raes, Crop Yield Response to Water. Rome, Italy: FAO, Irrigation and Drainage Paper 66, 2012.

[2]  M. Dhanaraju, P. Chenniappan, K. Ramalingam, S. Pazhanivelan, and R. Kaliaperumal, “Smart farming: Internet of Things (IoT)-based sustainable agriculture,” Agriculture, vol. 12, no. 10, Art. no. 1745, 2022, doi: 10.3390/agriculture12101745.

[3]  S. Adla, N. K. Rai, S. H. Karumanchi, S. Tripathi, M. Disse, and S. Pande, “Laboratory calibration and performance evaluation of low-cost capacitive and very low-cost resistive soil moisture sensors,” Sensors, vol. 20, no. 2, Art. no. 363, 2020, doi: 10.3390/s20020363.

[4]  H. Hersbach et al., “The ERA5 global reanalysis,” Q. J. R. Meteorol. Soc., vol. 146, pp. 1999–2049, 2020, doi: 10.1002/qj.3803.

[5]  S. Rasp et al., “WeatherBench 2: A benchmark for the next generation of data-driven global weather models,” J. Adv. Model. Earth Syst., vol. 16, 2024, doi: 10.1029/2023MS004019.

[6]  Open-Meteo, “Historical Weather API,” ERA5. [Online]. Available: https://open-meteo.com/en/docs/historical-weather-api

[7]  MCTR07, “AgriSense AI Karnataka benchmark,” research directory, commit b38e564, 2026. [Online]. Available: https://github.com/MCTR07/agrisense-ai-dashboard

[8]  R. J. Hyndman and G. Athanasopoulos, Forecasting: Principles and Practice, 3rd ed. Melbourne, Australia: OTexts, 2021, sec. 5.10.

[9]  L. Breiman, “Random forests,” Mach. Learn., vol. 45, pp. 5–32, 2001, doi: 10.1023/A:1010933404324.

[10]  J. H. Friedman, “Greedy function approximation: A gradient boosting machine,” Ann. Statist., vol. 29, pp. 1189–1232, 2001, doi: 10.1214/aos/1013203451.

[11]  F. Pedregosa et al., “Scikit-learn: Machine learning in Python,” J. Mach. Learn. Res., vol. 12, pp. 2825–2830, 2011.

[12]  G. W. Brier, “Verification of forecasts expressed in terms of probability,” Mon. Weather Rev., vol. 78, no. 1, pp. 1–3, 1950.

[13]  D. N. Politis and J. P. Romano, “A circular block-resampling procedure for stationary data,” in Exploring the Limits of Bootstrap, R. LePage and L. Billard, Eds. Wiley, 1992.
